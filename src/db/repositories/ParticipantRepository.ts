import prisma from '../client';

export class ParticipantRepository {
  /** Add a participant to a room with their dummy name. */
  static async addParticipant(input: {
    roomId: string;
    userId: string;
    dummyName: string;
  }) {
    return prisma.participant.create({
      data: {
        roomId: input.roomId,
        userId: input.userId,
        dummyName: input.dummyName,
      },
    });
  }

  /** Find a participant by user + room (check if already joined). */
  static async findByUserAndRoom(userId: string, roomId: string) {
    return prisma.participant.findFirst({
      where: { userId, roomId },
    });
  }

  /** Find a participant by their ID. */
  static async findById(id: string) {
    return prisma.participant.findUnique({ where: { id } });
  }

  /** Find a participant by ID and include their user record (for winner reveal). */
  static async findByIdWithUser(id: string) {
    return prisma.participant.findUnique({
      where: { id },
      include: { user: true },
    });
  }

  /** List all participants in a room (public — no user join). */
  static async listByRoom(roomId: string) {
    return prisma.participant.findMany({
      where: { roomId },
      select: {
        id: true,
        dummyName: true,
        joinedAt: true,
        // Deliberately exclude userId and user relation
      },
    });
  }

  /** Count participants in a room. */
  static async countByRoom(roomId: string): Promise<number> {
    return prisma.participant.count({ where: { roomId } });
  }

  /** List dummy names already used in a room (for collision avoidance). */
  static async listDummyNamesInRoom(roomId: string): Promise<string[]> {
    const participants = await prisma.participant.findMany({
      where: { roomId },
      select: { dummyName: true },
    });
    return participants.map(p => p.dummyName);
  }
}
