import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';
import { ParticipantRepository } from '@/db/repositories/ParticipantRepository';
import { generateDummyName } from '@/lib/dummyNameGenerator';
import { globalEngine } from '@/realtime/socket-server';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomCode: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { roomCode } = await params;
    const room = await AuctionRoomRepository.findByRoomCode(roomCode);
    if (!room) {
      return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
    }

    // Check if already joined
    let participant = await ParticipantRepository.findByUserAndRoom(user.id, room.id);
    if (participant) {
      return NextResponse.json({
        success: true,
        participantId: participant.id,
        dummyName: participant.dummyName,
        isHost: room.hostId === user.id,
        roomId: room.id,
        alreadyJoined: true,
      });
    }

    // Check max participants
    if (room.maxParticipants) {
      const count = await ParticipantRepository.countByRoom(room.id);
      if (count >= room.maxParticipants) {
        return NextResponse.json({ error: 'Room is full.' }, { status: 403 });
      }
    }

    // Generate server-side dummy name
    const existingNames = await ParticipantRepository.listDummyNamesInRoom(room.id);
    const dummyName = generateDummyName(existingNames);

    // Create participant in DB
    participant = await ParticipantRepository.addParticipant({
      roomId: room.id,
      userId: user.id,
      dummyName,
    });

    // Add to engine if room exists in engine
    if (globalEngine.hasRoom(room.id)) {
      try {
        globalEngine.addParticipantToRoom(room.id, {
          participantId: participant.id,
          userId: user.id,
          roomId: room.id,
          dummyName,
          joinedAt: Date.now(),
        });
      } catch { /* already added */ }
    }

    return NextResponse.json({
      success: true,
      participantId: participant.id,
      dummyName,
      isHost: room.hostId === user.id,
      roomId: room.id,
      alreadyJoined: false,
    });
  } catch (error: any) {
    console.error('Join room error:', error);
    return NextResponse.json({ error: 'Failed to join room.' }, { status: 500 });
  }
}
