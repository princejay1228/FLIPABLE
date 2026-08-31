import { NextResponse } from 'next/server';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';
import { ParticipantRepository } from '@/db/repositories/ParticipantRepository';
import { toPublicRoom } from '@/lib/sanitize';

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

    const participantCount = await ParticipantRepository.countByRoom(room.id);
    const participants = await ParticipantRepository.listByRoom(room.id);

    return NextResponse.json({
      room: toPublicRoom(room, participantCount),
      participants: participants.map(p => ({
        dummyName: p.dummyName,
        joinedAt: p.joinedAt,
      })),
    });
  } catch (error: any) {
    console.error('Get room error:', error);
    return NextResponse.json({ error: 'Failed to get room.' }, { status: 500 });
  }
}
