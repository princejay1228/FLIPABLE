import { NextResponse } from 'next/server';
import { registerUser } from '@/auth/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { realName, email, phone, password } = body;

    if (!realName || !email || !password || !phone) {
      return NextResponse.json(
        { error: 'Name, email, phone, and password are required.' },
        { status: 400 }
      );
    }

    const result = await registerUser({ realName, email, phone, password });

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    const response = NextResponse.json({
      success: true,
      userId: result.userId,
      token: result.token,
    });

    // Set HTTP-only cookie with JWT
    response.cookies.set('token', result.token!, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' && request.url.startsWith('https://'),
      sameSite: 'lax',
      maxAge: 86400, // 24 hours
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
