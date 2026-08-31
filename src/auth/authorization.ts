import { AuctionRoomRepository } from '../db/repositories/AuctionRoomRepository';
import { ParticipantRepository } from '../db/repositories/ParticipantRepository';
import { SettlementRepository } from '../db/repositories/SettlementRepository';

/**
 * Verify that the given user is the host of the room.
 * Throws an error if not.
 */
export async function assertIsHost(userId: string, roomId: string): Promise<void> {
  const room = await AuctionRoomRepository.findById(roomId);
  if (!room) {
    throw new Error('Room not found.');
  }
  if (room.hostId !== userId) {
    throw new Error('Only the host can perform this action.');
  }
}

/**
 * Verify that the given user is a participant of the room.
 * Throws an error if not. Returns the participant record.
 */
export async function assertIsParticipant(userId: string, roomId: string) {
  const participant = await ParticipantRepository.findByUserAndRoom(userId, roomId);
  if (!participant) {
    throw new Error('You are not a participant in this room.');
  }
  return participant;
}

/**
 * Verify that the user can reveal the winner's identity:
 * - Must be the host
 * - Auction must be SETTLED
 */
export async function assertCanRevealWinner(userId: string, roomId: string): Promise<void> {
  const room = await AuctionRoomRepository.findById(roomId);
  if (!room) {
    throw new Error('Room not found.');
  }
  if (room.hostId !== userId) {
    throw new Error('Only the host can reveal the winner\'s identity.');
  }
  if (room.status !== 'SETTLED') {
    throw new Error('Winner identity can only be revealed after settlement.');
  }
  const settlement = await SettlementRepository.getSettlement(roomId);
  if (!settlement || settlement.status !== 'SOLD') {
    throw new Error('No winner to reveal (auction ended with NO_SALE).');
  }
}
