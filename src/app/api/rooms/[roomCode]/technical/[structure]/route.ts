import { NextResponse } from 'next/server';
import { globalEngine } from '@/realtime/socket-server';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomCode: string; structure: string }> }
) {
  try {
    const { roomCode, structure } = await params;
    const room = await AuctionRoomRepository.findByRoomCode(roomCode);
    if (!room) {
      return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
    }

    if (!globalEngine.hasRoom(room.id)) {
      return NextResponse.json({ error: 'Room not active in engine.' }, { status: 404 });
    }

    const manager = globalEngine.getBidManager(room.id);

    switch (structure) {
      case 'heap':
        return NextResponse.json(manager.getHeapSnapshot());
      case 'hashtable':
        return NextResponse.json(manager.getHashTableSnapshot());
      case 'queue':
        return NextResponse.json(manager.getQueueSnapshot());
      case 'linkedlist':
        return NextResponse.json(manager.getLinkedListSnapshot());
      case 'avltree':
        return NextResponse.json(manager.getAVLTreeSnapshot());
      default:
        return NextResponse.json({ error: 'Unknown data structure.' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Technical snapshot error:', error);
    return NextResponse.json({ error: 'Failed to get snapshot.' }, { status: 500 });
  }
}
