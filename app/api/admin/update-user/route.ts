import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { isAdminUserId } from '@/lib/entitlements';


export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!(await isAdminUserId(session.user.id))) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { userId, updates } = await request.json();
    if (!userId || !updates) {
      return NextResponse.json({ error: 'Missing userId or updates' }, { status: 400 });
    }

    const allowedFields = ['plan', 'scans_used', 'scans_limit', 'name'];
    const safeUpdates: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (key in updates) safeUpdates[key] = updates[key];
    }

    if ('plan' in safeUpdates && !['free', 'pro', 'team'].includes(String(safeUpdates.plan))) {
      return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });
    }
    for (const key of ['scans_used', 'scans_limit']) {
      if (key in safeUpdates && !(Number.isInteger(safeUpdates[key]) && (safeUpdates[key] as number) >= 0)) {
        return NextResponse.json({ error: `${key} must be a whole number` }, { status: 400 });
      }
    }

    if (Object.keys(safeUpdates).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: safeUpdates,
    });

    return NextResponse.json({
      success: true,
      profile: {
        id: updated.id,
        email: updated.email,
        full_name: updated.name,
        plan: updated.plan,
        scans_used: updated.scans_used,
        scans_limit: updated.scans_limit,
      },
    });
  } catch (error: unknown) {
    console.error('Admin update-user error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to update user' },
      { status: 500 }
    );
  }
}
