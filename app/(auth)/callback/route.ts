import { NextResponse } from 'next/server';

// NextAuth handles OAuth callbacks via /api/auth/callback/google automatically.
// This route exists only for backwards compatibility redirects.
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}/dashboard`);
}
