import { randomBytes } from 'crypto';
import { AuctionRoomRepository } from '../db/repositories/AuctionRoomRepository';

/**
 * Characters used for room code generation.
 * Excludes easily confused characters (0/O, 1/I/L) for readability.
 */
const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

/**
 * Generate a cryptographically random room code.
 */
function generateRandomCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CHARSET[bytes[i] % CHARSET.length];
  }
  return code;
}

/**
 * Generate a unique, collision-safe room code.
 * Checks against the database to ensure uniqueness among active rooms.
 *
 * @returns A 6-character alphanumeric room code
 */
export async function generateRoomCode(): Promise<string> {
  const MAX_ATTEMPTS = 20;

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const code = generateRandomCode();
    const exists = await AuctionRoomRepository.existsByRoomCode(code);
    if (!exists) {
      return code;
    }
  }

  // Extremely unlikely to reach here — 30^6 = ~729 million possible codes
  throw new Error('Unable to generate unique room code. Please try again.');
}
