import prisma from '../client';

export class AuctionRoomRepository {
  /** Create a new auction room. */
  static async createRoom(input: {
    roomCode: string;
    hostId: string;
    itemName: string;
    description: string;
    category: string;
    imageUrl?: string | null;
    imageUrls?: string | null;
    quantity: number;
    startingPrice: number;
    minIncrement: number;
    reservePrice?: number | null;
    durationSeconds: number;
    maxParticipants?: number | null;
  }) {
    return prisma.auctionRoom.create({
      data: {
        roomCode: input.roomCode,
        hostId: input.hostId,
        itemName: input.itemName,
        description: input.description,
        category: input.category,
        imageUrl: input.imageUrl ?? null,
        imageUrls: input.imageUrls ?? null,
        quantity: input.quantity,
        startingPrice: input.startingPrice,
        minIncrement: input.minIncrement,
        reservePrice: input.reservePrice ?? null,
        durationSeconds: input.durationSeconds,
        maxParticipants: input.maxParticipants ?? null,
      },
    });
  }

  /** Find a room by its unique room code. */
  static async findByRoomCode(roomCode: string) {
    return prisma.auctionRoom.findUnique({ where: { roomCode } });
  }

  /** Find a room by its internal ID. */
  static async findById(id: string) {
    return prisma.auctionRoom.findUnique({ where: { id } });
  }

  /** Update room status. */
  static async updateStatus(id: string, status: string) {
    return prisma.auctionRoom.update({
      where: { id },
      data: { status },
    });
  }

  /** Generic update for room fields (timing, status, etc.). */
  static async updateRoom(id: string, data: {
    status?: string;
    startedAt?: Date | null;
    endedAt?: Date | null;
    pausedAt?: Date | null;
    elapsedActiveMs?: number;
  }) {
    return prisma.auctionRoom.update({
      where: { id },
      data,
    });
  }

  /** List all rooms hosted by a user. */
  static async listByHost(hostId: string) {
    return prisma.auctionRoom.findMany({
      where: { hostId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** List all active rooms (not SETTLED). */
  static async listActive() {
    return prisma.auctionRoom.findMany({
      where: { status: { not: 'SETTLED' } },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Check if a room code already exists. */
  static async existsByRoomCode(roomCode: string): Promise<boolean> {
    const room = await prisma.auctionRoom.findUnique({ where: { roomCode }, select: { id: true } });
    return room !== null;
  }

  /** Find room with participants included. */
  static async findByRoomCodeWithParticipants(roomCode: string) {
    return prisma.auctionRoom.findUnique({
      where: { roomCode },
      include: { participants: true },
    });
  }
}
