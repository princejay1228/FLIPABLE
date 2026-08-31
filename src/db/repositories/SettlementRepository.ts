import prisma from '../client';

export class SettlementRepository {
  /** Save a settlement record for a completed auction. */
  static async saveSettlement(input: {
    roomId: string;
    winnerParticipantId: string | null;
    winningAmount: number | null;
    status: string; // 'SOLD' | 'NO_SALE'
    totalBids: number;
    totalParticipants: number;
    durationSeconds: number;
  }) {
    return prisma.settlement.create({
      data: {
        roomId: input.roomId,
        winnerParticipantId: input.winnerParticipantId,
        winningAmount: input.winningAmount,
        status: input.status,
        totalBids: input.totalBids,
        totalParticipants: input.totalParticipants,
        durationSeconds: input.durationSeconds,
      },
    });
  }

  /** Get the settlement record for a room. */
  static async getSettlement(roomId: string) {
    return prisma.settlement.findUnique({ where: { roomId } });
  }
}
