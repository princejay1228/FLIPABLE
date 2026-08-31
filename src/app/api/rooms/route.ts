import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';
import { AuctionRoomRepository } from '@/db/repositories/AuctionRoomRepository';
import { ParticipantRepository } from '@/db/repositories/ParticipantRepository';
import { generateRoomCode } from '@/lib/roomCodeGenerator';
import { generateDummyName } from '@/lib/dummyNameGenerator';
import { globalEngine } from '@/realtime/socket-server';
import { z } from 'zod';

const CreateRoomSchema = z.object({
  itemName: z.string().min(1, 'Item name is required.'),
  description: z.string().min(1, 'Description is required.'),
  category: z.string().min(1, 'Category is required.'),
  imageUrl: z.string().url('Invalid image URL.').optional().nullable().or(z.literal('')),
  imageUrls: z.array(z.string().url('Invalid image URL.')).optional().nullable(),
  quantity: z.number().int().positive().optional().default(1),
  startingPrice: z.number().positive('Starting price must be positive.'),
  minIncrement: z.number().positive('Minimum increment must be positive.'),
  reservePrice: z.number().min(0).optional().nullable(),
  durationSeconds: z.number().int().min(60, 'Duration must be at least 60 seconds.'),
  maxParticipants: z.number().int().positive().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json();
    console.log('[DEBUG] Create Room Body:', body);
    
    const parsed = CreateRoomSchema.safeParse({
      ...body,
      quantity: body.quantity ? Number(body.quantity) : 1,
      startingPrice: Number(body.startingPrice),
      minIncrement: Number(body.minIncrement),
      reservePrice: body.reservePrice && Number(body.reservePrice) > 0 ? Number(body.reservePrice) : null,
      durationSeconds: Number(body.durationSeconds),
      maxParticipants: body.maxParticipants ? Number(body.maxParticipants) : null,
    });

    if (!parsed.success) {
      const errorMsg = parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
      console.log('[DEBUG] Zod Error:', errorMsg);
      return NextResponse.json(
        { error: errorMsg || 'Invalid input parameters.' },
        { status: 400 }
      );
    }

    const {
      itemName, description, category, imageUrl, imageUrls, quantity,
      startingPrice, minIncrement, reservePrice,
      durationSeconds, maxParticipants
    } = parsed.data;

    // Generate unique room code
    const roomCode = await generateRoomCode();

    // Create room in DB
    const room = await AuctionRoomRepository.createRoom({
      roomCode,
      hostId: user.id,
      itemName,
      description,
      category,
      imageUrl,
      imageUrls: imageUrls && imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
      quantity,
      startingPrice,
      minIncrement,
      reservePrice: reservePrice ?? null,
      durationSeconds,
      maxParticipants: maxParticipants ?? null,
    });

    // Create engine room
    globalEngine.createRoom({
      roomId: room.id,
      roomCode: room.roomCode,
      hostId: user.id,
      itemName: room.itemName,
      description: room.description,
      category: room.category,
      imageUrl: room.imageUrl,
      imageUrls: imageUrls || [],
      quantity: room.quantity,
      startingPrice: room.startingPrice,
      minIncrement: room.minIncrement,
      reservePrice: room.reservePrice,
      durationSeconds: room.durationSeconds,
      maxParticipants: room.maxParticipants,
      status: 'WAITING',
    });

    // Auto-join host as participant
    const dummyName = generateDummyName([]);
    const participant = await ParticipantRepository.addParticipant({
      roomId: room.id,
      userId: user.id,
      dummyName,
    });

    globalEngine.addParticipantToRoom(room.id, {
      participantId: participant.id,
      userId: user.id,
      roomId: room.id,
      dummyName,
      joinedAt: Date.now(),
    });

    return NextResponse.json({
      success: true,
      roomCode: room.roomCode,
      roomId: room.id,
    });
  } catch (error: any) {
    console.error('Create room error:', error);
    return NextResponse.json({ error: 'Failed to create room.' }, { status: 500 });
  }
}
