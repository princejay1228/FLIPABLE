import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { AuctionEngine } from '../engine/AuctionEngine';
import { Participant } from '../engine/types';
import { getCurrentUserFromSocketAuth } from '../auth/auth';
import { ParticipantRepository } from '../db/repositories/ParticipantRepository';
import { AuctionRoomRepository } from '../db/repositories/AuctionRoomRepository';
import { BidRepository } from '../db/repositories/BidRepository';
import { SettlementRepository } from '../db/repositories/SettlementRepository';
import { generateDummyName } from '../lib/dummyNameGenerator';
import { generateRoomCode } from '../lib/roomCodeGenerator';
import { toPublicBid, toPublicSettlement } from '../lib/sanitize';
import { SOCKET_EVENTS, type AuctionStatePayload, type AuctionSettledPayload } from './events';

// We share a single engine instance in memory.
export const globalEngine = new AuctionEngine();

// Map socket.id → { userId, participantId, roomId, dummyName }
interface SocketSession {
  userId: string;
  participantId?: string;
  roomId?: string;
  dummyName?: string;
}
const socketSessions = new Map<string, SocketSession>();

// Rate Limiting
const bidRateLimits = new Map<string, number>();
const BID_RATE_LIMIT_MS = 500; // Max 1 bid per 500ms per participant

// Map to track roomId ↔ roomCode for reverse lookup
const roomIdToCode = new Map<string, string>();
const roomCodeToId = new Map<string, string>();

export function initSocketServer(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
      credentials: true,
    }
  });

  // ─── Authentication Middleware ───
  io.use(async (socket, next) => {
    try {
      const user = await getCurrentUserFromSocketAuth(socket.handshake.auth);
      if (!user) {
        // Allow unauthenticated connections but mark them
        // They won't be able to perform protected actions
        return next();
      }
      socketSessions.set(socket.id, { userId: user.id });
      next();
    } catch {
      next();
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log('Client connected:', socket.id);

    // ─── JOIN ROOM ───
    socket.on(SOCKET_EVENTS.JOIN_ROOM, async (data: { roomCode: string }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Authentication required.' });
          return;
        }

        const { roomCode } = data;
        if (!roomCode) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Room code is required.' });
          return;
        }

        // Find room in DB
        const room = await AuctionRoomRepository.findByRoomCode(roomCode);
        if (!room) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Room not found.' });
          return;
        }

        // Check if already a participant
        let participant = await ParticipantRepository.findByUserAndRoom(session.userId, room.id);

        if (!participant) {
          // Check max participants
          if (room.maxParticipants) {
            const count = await ParticipantRepository.countByRoom(room.id);
            if (count >= room.maxParticipants) {
              socket.emit(SOCKET_EVENTS.ERROR, { error: 'Room is full.' });
              return;
            }
          }

          // Generate server-side dummy name
          const existingNames = await ParticipantRepository.listDummyNamesInRoom(room.id);
          const dummyName = generateDummyName(existingNames);

          // Create participant in DB
          participant = await ParticipantRepository.addParticipant({
            roomId: room.id,
            userId: session.userId,
            dummyName,
          });
        }

        // Ensure engine room exists
        if (!globalEngine.hasRoom(room.id)) {
          globalEngine.createRoom({
            roomId: room.id,
            roomCode: room.roomCode,
            hostId: room.hostId,
            itemName: room.itemName,
            description: room.description,
            category: room.category,
            imageUrl: room.imageUrl,
            imageUrls: room.imageUrls ? JSON.parse(room.imageUrls) : null,
            quantity: room.quantity,
            startingPrice: room.startingPrice,
            minIncrement: room.minIncrement,
            reservePrice: room.reservePrice,
            durationSeconds: room.durationSeconds,
            maxParticipants: room.maxParticipants,
            status: room.status as any,
            startedAt: room.startedAt?.getTime(),
            endedAt: room.endedAt?.getTime(),
          });
        }

        // Add participant to engine
        const engineParticipant: Participant = {
          participantId: participant.id,
          userId: session.userId,
          roomId: room.id,
          dummyName: participant.dummyName,
          joinedAt: participant.joinedAt.getTime(),
        };
        try {
          globalEngine.addParticipantToRoom(room.id, engineParticipant);
        } catch { /* already added */ }

        // Update socket session
        session.participantId = participant.id;
        session.roomId = room.id;
        session.dummyName = participant.dummyName;

        // Track room code mapping
        roomIdToCode.set(room.id, room.roomCode);
        roomCodeToId.set(room.roomCode, room.id);

        // Join Socket.IO room
        socket.join(room.id);

        // Send join confirmation to this client only
        socket.emit(SOCKET_EVENTS.ROOM_JOINED, {
          roomCode: room.roomCode,
          roomId: room.id,
          dummyName: participant.dummyName,
          participantId: participant.id,
          isHost: room.hostId === session.userId,
        });

        // Broadcast new participant to room (sanitized)
        socket.to(room.id).emit(SOCKET_EVENTS.PARTICIPANT_JOINED, {
          dummyName: participant.dummyName,
        });

        // Send current state
        try {
          const manager = globalEngine.getBidManager(room.id);
          const publicState = manager.getPublicState();
          const remaining = globalEngine.getRemainingSeconds(room.id);
          const pCount = globalEngine.getParticipantCount(room.id);
          const config = globalEngine.getRoomConfig(room.id);

          const statePayload: AuctionStatePayload = {
            ...publicState,
            remainingSeconds: remaining,
            participantCount: pCount,
            itemName: config.itemName,
            description: config.description,
            category: config.category,
            imageUrl: config.imageUrl,
            imageUrls: config.imageUrls,
            startingPrice: config.startingPrice,
            minIncrement: config.minIncrement,
          };
          socket.emit(SOCKET_EVENTS.AUCTION_STATE, statePayload);
        } catch { /* room may not be fully initialized yet */ }

        console.log(`${participant.dummyName} joined room ${roomCode}`);

      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.ERROR, { error: e.message || 'Failed to join room.' });
      }
    });

    // ─── SUBMIT BID ───
    socket.on(SOCKET_EVENTS.SUBMIT_BID, async (data: { roomCode: string; amount: number }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId || !session.participantId || !session.roomId) {
          socket.emit(SOCKET_EVENTS.BID_REJECTED, { reason: 'Authentication required. Please join the room first.' });
          return;
        }

        const now = Date.now();
        const lastBidTime = bidRateLimits.get(session.participantId) || 0;
        if (now - lastBidTime < BID_RATE_LIMIT_MS) {
          socket.emit(SOCKET_EVENTS.BID_REJECTED, { reason: 'You are bidding too fast. Please slow down.' });
          return;
        }
        bidRateLimits.set(session.participantId, now);

        const amount = Number(data.amount);
        if (!amount || isNaN(amount) || amount <= 0) {
          socket.emit(SOCKET_EVENTS.BID_REJECTED, { reason: 'Invalid bid amount.' });
          return;
        }

        const result = globalEngine.submitBid(session.roomId, {
          participantId: session.participantId,
          amount,
        });

        if (result.success && result.bidNode) {
          // Persist bid to DB
          try {
            await BidRepository.saveBid({
              roomId: session.roomId,
              participantId: session.participantId,
              amount: result.bidNode.amount,
              sequenceNumber: result.bidNode.sequenceNumber,
              isValid: true,
            });
          } catch (e) {
            console.error('Failed to persist bid:', e);
          }

          // Send acceptance to submitter (sanitized)
          const publicBid = toPublicBid(result.bidNode);
          socket.emit(SOCKET_EVENTS.BID_ACCEPTED, publicBid);

          // Broadcast to room (sanitized)
          const manager = globalEngine.getBidManager(session.roomId);
          const publicState = manager.getPublicState();
          const remaining = globalEngine.getRemainingSeconds(session.roomId);
          const pCount = globalEngine.getParticipantCount(session.roomId);

          const config = globalEngine.getRoomConfig(session.roomId);

          io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STATE, {
            ...publicState,
            remainingSeconds: remaining,
            participantCount: pCount,
            itemName: config.itemName,
            description: config.description,
            category: config.category,
            imageUrl: config.imageUrl,
            imageUrls: config.imageUrls,
            startingPrice: config.startingPrice,
            minIncrement: config.minIncrement,
          });
          io.to(session.roomId).emit(SOCKET_EVENTS.BID_NEW, publicBid);
        } else {
          // Persist rejected bid for audit
          if (result.bidNode) {
            try {
              await BidRepository.saveBid({
                roomId: session.roomId,
                participantId: session.participantId,
                amount: result.bidNode.amount,
                sequenceNumber: result.bidNode.sequenceNumber,
                isValid: false,
                rejectionReason: result.rejectionReason,
              });
            } catch { /* non-critical */ }
          }

          socket.emit(SOCKET_EVENTS.BID_REJECTED, {
            reason: result.rejectionReason || 'Bid rejected.',
          });
        }
      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.BID_REJECTED, { reason: e.message || 'Failed to process bid.' });
      }
    });

    // ─── START AUCTION (Host Only) ───
    socket.on(SOCKET_EVENTS.START_AUCTION, async (data: { roomCode: string }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId || !session.roomId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Authentication required.' });
          return;
        }

        // Verify host
        const room = await AuctionRoomRepository.findById(session.roomId);
        if (!room || room.hostId !== session.userId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Only the host can start the auction.' });
          return;
        }

        // Start with auto-expiration callback
        globalEngine.startAuction(session.roomId, async () => {
          try {
            globalEngine.endAuction(session.roomId!);
            await AuctionRoomRepository.updateRoom(session.roomId!, {
              status: 'ENDED',
              endedAt: new Date(),
            });

            const config = globalEngine.getRoomConfig(session.roomId!);
            io.to(session.roomId!).emit(SOCKET_EVENTS.AUCTION_STATE, {
              ...manager.getPublicState(),
              remainingSeconds: 0,
              participantCount: globalEngine.getParticipantCount(session.roomId!),
              itemName: config.itemName,
              description: config.description,
              category: config.category,
              imageUrl: config.imageUrl,
              imageUrls: config.imageUrls,
              startingPrice: config.startingPrice,
              minIncrement: config.minIncrement,
            });
            io.to(session.roomId!).emit(SOCKET_EVENTS.AUCTION_ENDED);

            // Auto-settle
            const settlement = globalEngine.settle(session.roomId!);
            await persistSettlement(session.roomId!, settlement);

            const winnerDummyName = settlement.winnerParticipantId
              ? await getWinnerDummyName(settlement.winnerParticipantId)
              : null;

            const settledPayload: AuctionSettledPayload = {
              winnerDummyName,
              winningAmount: settlement.winningAmount,
              status: settlement.status,
              totalBids: settlement.totalBids,
              totalParticipants: settlement.totalParticipants,
              durationSeconds: settlement.durationSeconds,
            };
            io.to(session.roomId!).emit(SOCKET_EVENTS.AUCTION_SETTLED, settledPayload);

            await AuctionRoomRepository.updateRoom(session.roomId!, { status: 'SETTLED' });
          } catch (e) {
            console.error('Auto-expire error:', e);
          }
        });

        // Update DB
        const config = globalEngine.getRoomConfig(session.roomId);
        await AuctionRoomRepository.updateRoom(session.roomId, {
          status: 'LIVE',
          startedAt: config.startedAt ? new Date(config.startedAt) : new Date(),
          endedAt: config.endedAt ? new Date(config.endedAt) : null,
        });

        // Broadcast
        const manager = globalEngine.getBidManager(session.roomId);
        const statePayload: AuctionStatePayload = {
          ...manager.getPublicState(),
          remainingSeconds: globalEngine.getRemainingSeconds(session.roomId),
          participantCount: globalEngine.getParticipantCount(session.roomId),
          itemName: config.itemName,
          description: config.description,
          category: config.category,
          imageUrl: config.imageUrl,
          imageUrls: config.imageUrls,
          startingPrice: config.startingPrice,
          minIncrement: config.minIncrement,
        };
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STATE, statePayload);
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STARTED);

        console.log(`Auction started in room ${session.roomId}`);
      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.ERROR, { error: e.message || 'Failed to start auction.' });
      }
    });

    // ─── PAUSE AUCTION (Host Only) ───
    socket.on(SOCKET_EVENTS.PAUSE_AUCTION, async (data: { roomCode: string }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId || !session.roomId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Authentication required.' });
          return;
        }

        const room = await AuctionRoomRepository.findById(session.roomId);
        if (!room || room.hostId !== session.userId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Only the host can pause the auction.' });
          return;
        }

        globalEngine.pauseAuction(session.roomId);
        await AuctionRoomRepository.updateRoom(session.roomId, {
          status: 'PAUSED',
          pausedAt: new Date(),
        });

        const manager = globalEngine.getBidManager(session.roomId);
        const config = globalEngine.getRoomConfig(session.roomId);
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STATE, {
          ...manager.getPublicState(),
          remainingSeconds: globalEngine.getRemainingSeconds(session.roomId),
          participantCount: globalEngine.getParticipantCount(session.roomId),
          itemName: config.itemName,
          description: config.description,
          category: config.category,
          imageUrl: config.imageUrl,
          imageUrls: config.imageUrls,
          startingPrice: config.startingPrice,
          minIncrement: config.minIncrement,
        });
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_PAUSED);
      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.ERROR, { error: e.message || 'Failed to pause auction.' });
      }
    });

    // ─── RESUME AUCTION (Host Only) ───
    socket.on(SOCKET_EVENTS.RESUME_AUCTION, async (data: { roomCode: string }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId || !session.roomId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Authentication required.' });
          return;
        }

        const room = await AuctionRoomRepository.findById(session.roomId);
        if (!room || room.hostId !== session.userId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Only the host can resume the auction.' });
          return;
        }

        globalEngine.resumeAuction(session.roomId);
        await AuctionRoomRepository.updateRoom(session.roomId, {
          status: 'LIVE',
          pausedAt: null,
        });

        const manager = globalEngine.getBidManager(session.roomId);
        const config = globalEngine.getRoomConfig(session.roomId);
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STATE, {
          ...manager.getPublicState(),
          remainingSeconds: globalEngine.getRemainingSeconds(session.roomId),
          participantCount: globalEngine.getParticipantCount(session.roomId),
          itemName: config.itemName,
          description: config.description,
          category: config.category,
          imageUrl: config.imageUrl,
          imageUrls: config.imageUrls,
          startingPrice: config.startingPrice,
          minIncrement: config.minIncrement,
        });
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_RESUMED);
      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.ERROR, { error: e.message || 'Failed to resume auction.' });
      }
    });

    // ─── END AUCTION (Host Only) ───
    socket.on(SOCKET_EVENTS.END_AUCTION, async (data: { roomCode: string }) => {
      try {
        const session = socketSessions.get(socket.id);
        if (!session?.userId || !session.roomId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Authentication required.' });
          return;
        }

        const room = await AuctionRoomRepository.findById(session.roomId);
        if (!room || room.hostId !== session.userId) {
          socket.emit(SOCKET_EVENTS.ERROR, { error: 'Only the host can end the auction.' });
          return;
        }

        globalEngine.endAuction(session.roomId);
        await AuctionRoomRepository.updateRoom(session.roomId, {
          status: 'ENDED',
          endedAt: new Date(),
        });

        const manager = globalEngine.getBidManager(session.roomId);
        const config = globalEngine.getRoomConfig(session.roomId);
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_STATE, {
          ...manager.getPublicState(),
          remainingSeconds: 0,
          participantCount: globalEngine.getParticipantCount(session.roomId),
          itemName: config.itemName,
          description: config.description,
          category: config.category,
          imageUrl: config.imageUrl,
          imageUrls: config.imageUrls,
          startingPrice: config.startingPrice,
          minIncrement: config.minIncrement,
        });
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_ENDED);

        // Auto-settle
        const settlement = globalEngine.settle(session.roomId);
        await persistSettlement(session.roomId, settlement);

        const winnerDummyName = settlement.winnerParticipantId
          ? await getWinnerDummyName(settlement.winnerParticipantId)
          : null;

        const settledPayload: AuctionSettledPayload = {
          winnerDummyName,
          winningAmount: settlement.winningAmount,
          status: settlement.status,
          totalBids: settlement.totalBids,
          totalParticipants: settlement.totalParticipants,
          durationSeconds: settlement.durationSeconds,
        };
        io.to(session.roomId).emit(SOCKET_EVENTS.AUCTION_SETTLED, settledPayload);

        await AuctionRoomRepository.updateRoom(session.roomId, { status: 'SETTLED' });
        console.log(`Auction ended and settled in room ${session.roomId}`);
      } catch (e: any) {
        socket.emit(SOCKET_EVENTS.ERROR, { error: e.message || 'Failed to end auction.' });
      }
    });

    // ─── DISCONNECT ───
    socket.on('disconnect', () => {
      socketSessions.delete(socket.id);
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
}

// ─── Helper Functions ───

async function persistSettlement(roomId: string, settlement: any) {
  try {
    await SettlementRepository.saveSettlement({
      roomId,
      winnerParticipantId: settlement.winnerParticipantId,
      winningAmount: settlement.winningAmount,
      status: settlement.status,
      totalBids: settlement.totalBids,
      totalParticipants: settlement.totalParticipants,
      durationSeconds: settlement.durationSeconds,
    });
  } catch (e) {
    console.error('Failed to persist settlement:', e);
  }
}

async function getWinnerDummyName(participantId: string): Promise<string | null> {
  try {
    const participant = await ParticipantRepository.findById(participantId);
    return participant?.dummyName ?? null;
  } catch {
    return null;
  }
}
