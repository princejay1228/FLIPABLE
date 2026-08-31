import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/auth/auth';
import prisma from '@/db/client';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const hosted = await prisma.auctionRoom.findMany({
      where: { hostId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        settlement: true,
      }
    });

    const participated = await prisma.participant.findMany({
      where: { userId: user.id },
      orderBy: { joinedAt: 'desc' },
      include: {
        room: {
          include: {
            settlement: true,
          }
        },
      }
    });

    return NextResponse.json({
      success: true,
      hosted,
      participated,
    });
  } catch (error) {
    console.error('History fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}
