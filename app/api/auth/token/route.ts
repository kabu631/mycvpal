import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Read the raw session JWT from the httpOnly cookie (Auth.js v5 names first, then legacy v4 names).
  const rawToken =
    request.cookies.get('__Secure-authjs.session-token')?.value ||
    request.cookies.get('authjs.session-token')?.value ||
    request.cookies.get('__Secure-next-auth.session-token')?.value ||
    request.cookies.get('next-auth.session-token')?.value;

  if (!rawToken) {
    return NextResponse.json({ error: 'No session token found.' }, { status: 401 });
  }

  return NextResponse.json({ token: rawToken });
}
