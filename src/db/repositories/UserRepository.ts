import prisma from '../client';

export class UserRepository {
  /** Create a new user. Password must already be hashed before calling this. */
  static async createUser(input: {
    realName: string;
    email: string;
    phone?: string;
    passwordHash: string;
  }) {
    return prisma.user.create({
      data: {
        realName: input.realName,
        email: input.email,
        phone: input.phone ?? null,
        passwordHash: input.passwordHash,
      },
    });
  }

  /** Find a user by email (for login). */
  static async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  /** Find a user by ID. */
  static async findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }

  /** Check if an email is already registered. */
  static async existsByEmail(email: string): Promise<boolean> {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    return user !== null;
  }
}
