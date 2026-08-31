import { createHmac, randomBytes } from 'crypto';
import jwt from 'jsonwebtoken';
import { IncomingMessage } from 'http';
import { UserRepository } from '../db/repositories/UserRepository';
import { z } from 'zod';

const JWT_SECRET = process.env.JWT_SECRET || 'auction-platform-dev-secret-change-in-production';
const TOKEN_EXPIRY = '24h';

/**
 * Hash a password using HMAC-SHA256 with a random salt.
 * Format: salt:hash
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = createHmac('sha256', salt).update(password).digest('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) return false;
  const computedHash = createHmac('sha256', salt).update(password).digest('hex');
  return hash === computedHash;
}

/**
 * Generate a JWT token for a user.
 */
export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

/**
 * Verify a JWT token and return the payload.
 */
export function verifyToken(token: string): { userId: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    return payload;
  } catch {
    return null;
  }
}

/**
 * Extract the token from a cookie header string.
 */
function extractTokenFromCookies(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.split(';').find(c => c.trim().startsWith('token='));
  if (!match) return null;
  return match.split('=')[1]?.trim() || null;
}

/**
 * Get the current authenticated user from a Next.js Request object.
 */
export async function getCurrentUser(req: Request) {
  let token: string | null = null;
  
  // 1. Check Authorization header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }

  // 2. Check cookies
  if (!token) {
    try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    token = cookieStore.get('token')?.value || null;
    console.log('[DEBUG] Token from next/headers cookies():', token ? 'found' : 'null');
    } catch (e) {
      console.log('[DEBUG] next/headers cookies() threw error:', e);
      const cookieHeader = req.headers.get('cookie');
      console.log('[DEBUG] cookieHeader from req:', cookieHeader);
      token = extractTokenFromCookies(cookieHeader ?? undefined);
      console.log('[DEBUG] extracted token:', token ? 'found' : 'null');
    }
  }

  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  return UserRepository.findById(payload.userId);
}

/**
 * Get the current authenticated user from a raw IncomingMessage (for Socket.IO).
 */
export async function getCurrentUserFromRequest(req: IncomingMessage) {
  const cookieHeader = req.headers.cookie;
  const token = extractTokenFromCookies(cookieHeader);
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  return UserRepository.findById(payload.userId);
}

/**
 * Get the current authenticated user from a Socket.IO handshake auth object.
 */
export async function getCurrentUserFromSocketAuth(auth: { token?: string }) {
  if (!auth?.token) return null;

  const payload = verifyToken(auth.token);
  if (!payload) return null;

  return UserRepository.findById(payload.userId);
}

export interface AuthResult {
  success: boolean;
  message?: string;
  userId?: string;
  token?: string;
}

/**
 * Register a new user.
 */
const RegisterSchema = z.object({
  realName: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Invalid email format.'),
  phone: z.string().min(1, 'Phone number is required.'),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
});

export async function registerUser(input: {
  realName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthResult> {
  const parsed = RegisterSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.errors?.[0]?.message || 'Invalid input parameters.' };
  }

  // Check for existing user
  const exists = await UserRepository.existsByEmail(parsed.data.email);
  if (exists) {
    return { success: false, message: 'Email already registered.' };
  }

  const passwordHash = hashPassword(parsed.data.password);
  const user = await UserRepository.createUser({
    realName: parsed.data.realName.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    phone: parsed.data.phone.trim(),
    passwordHash,
  });

  const token = generateToken(user.id);
  return { success: true, userId: user.id, token };
}

/**
 * Login a user.
 */
const LoginSchema = z.object({
  email: z.string().email('Invalid email format.'),
  password: z.string().min(1, 'Password is required.'),
});

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const parsed = LoginSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.errors?.[0]?.message || 'Invalid input parameters.' };
  }

  const user = await UserRepository.findByEmail(parsed.data.email.trim().toLowerCase());
  if (!user) {
    return { success: false, message: 'Invalid email or password.' };
  }

  const valid = verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return { success: false, message: 'Invalid email or password.' };
  }

  const token = generateToken(user.id);
  return { success: true, userId: user.id, token };
}
