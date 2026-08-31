import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';
import { SettlementRepository } from '@/db/repositories/SettlementRepository';
import { ParticipantRepository } from '@/db/repositories/ParticipantRepository';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomCode: string }> }
) {
  try {
    const { roomCode } = await params;
    const room = await AuctionRoomRepository.findByRoomCode(roomCode);
    if (!room) {
      return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
    }

    const settlement = await SettlementRepository.getSettlement(room.id);
    if (!settlement) {
      return NextResponse.json({ error: 'Auction has not been settled yet.' }, { status: 404 });
    }

    // Get winner's dummy name (not real identity)
    let winnerDummyName: string | null = null;
    if (settlement.winnerParticipantId) {
      const participant = await ParticipantRepository.findById(settlement.winnerParticipantId);
      winnerDummyName = participant?.dummyName ?? null;
    }

    return NextResponse.json({
      roomCode,
      itemName: room.itemName,
      description: room.description,
      category: room.category,
      winnerDummyName,
      winningAmount: settlement.winningAmount,
      status: settlement.status,
      totalBids: settlement.totalBids,
      totalParticipants: settlement.totalParticipants,
      durationSeconds: settlement.durationSeconds,
      settledAt: settlement.settledAt,
    });
  } catch (error: any) {
    console.error('Get results error:', error);
    return NextResponse.json({ error: 'Failed to get results.' }, { status: 500 });
  }
}
