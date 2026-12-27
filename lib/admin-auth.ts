import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { isAdminUserId } from '@/lib/entitlements';

/** For admin API routes: the admin's email, or an error response to return. */
export async function requireAdmin(): Promise<{ email: string } | { error: NextResponse }> {
  const session = await auth();
  if (!session?.user?.id) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  const email = session.user.email || '';
  if (await isAdminUserId(session.user.id)) return { email };
  return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
}
