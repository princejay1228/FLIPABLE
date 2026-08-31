import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';
import { SettlementRepository } from '@/db/repositories/SettlementRepository';
import { ParticipantRepository } from '@/db/repositories/ParticipantRepository';
import { UserRepository } from '@/db/repositories/UserRepository';

export async function GET(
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

    // Only host can reveal
    if (room.hostId !== user.id) {
      return NextResponse.json(
        { error: 'Only the host can reveal the winner\'s identity.' },
        { status: 403 }
      );
    }

    // Must be settled
    if (room.status !== 'SETTLED') {
      return NextResponse.json(
        { error: 'Winner identity can only be revealed after settlement.' },
        { status: 400 }
      );
    }

    const settlement = await SettlementRepository.getSettlement(room.id);
    if (!settlement || settlement.status !== 'SOLD' || !settlement.winnerParticipantId) {
      return NextResponse.json(
        { error: 'No winner to reveal (auction ended with NO_SALE).' },
        { status: 400 }
      );
    }

    // Resolve: participantId → participant → userId → user
    const participant = await ParticipantRepository.findByIdWithUser(settlement.winnerParticipantId);
    if (!participant || !participant.user) {
      return NextResponse.json({ error: 'Winner data not found.' }, { status: 500 });
    }

    return NextResponse.json({
      dummyName: participant.dummyName,
      realName: participant.user.realName,
      email: participant.user.email,
      phone: participant.user.phone,
      winningAmount: settlement.winningAmount,
    });
  } catch (error: any) {
    console.error('Reveal error:', error);
    return NextResponse.json({ error: 'Failed to reveal winner.' }, { status: 500 });
  }
}
