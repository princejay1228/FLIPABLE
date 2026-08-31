import prisma from '../client';

export class BidRepository {
  /** Persist a bid record (valid or invalid). */
  static async saveBid(input: {
    roomId: string;
    participantId: string;
    amount: number;
    sequenceNumber: number;
    isValid: boolean;
    rejectionReason?: string | null;
  }) {
    return prisma.bid.create({
      data: {
        roomId: input.roomId,
        participantId: input.participantId,
        amount: input.amount,
        sequenceNumber: input.sequenceNumber,
        isValid: input.isValid,
        rejectionReason: input.rejectionReason ?? null,
      },
    });
  }

  /** List all bids for a room (ordered by sequence). */
  static async listBidsForRoom(roomId: string) {
    return prisma.bid.findMany({
      where: { roomId },
      orderBy: { sequenceNumber: 'asc' },
      include: {
        participant: {
          select: { dummyName: true },
        },
      },
    });
  }

  /** Count total bids in a room. */
  static async countByRoom(roomId: string): Promise<number> {
    return prisma.bid.count({ where: { roomId } });
  }

  /** Count valid bids in a room. */
  static async countValidByRoom(roomId: string): Promise<number> {
    return prisma.bid.count({ where: { roomId, isValid: true } });
  }
}
