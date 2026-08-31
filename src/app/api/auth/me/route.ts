import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // Return sanitized user data — NEVER expose passwordHash
    return NextResponse.json({
      user: {
        id: user.id,
        realName: user.realName,
        email: user.email,
      },
    });
  } catch {
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
