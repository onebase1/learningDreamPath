import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { 
        onboardingCompleted: true, 
        profession: true,
        experienceLevel: true 
      }
    });

    if (!user) {
      return NextResponse.json({ 
        onboardingCompleted: false, 
        profession: null,
        experienceLevel: null 
      });
    }

    return NextResponse.json({
      onboardingCompleted: user.onboardingCompleted || false,
      profession: user.profession,
      experienceLevel: user.experienceLevel
    });

  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}
