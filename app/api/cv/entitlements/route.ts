import { NextResponse } from 'next/server';
import { getEntitlements } from '@/lib/entitlements';
import { aiConfigured } from '@/lib/ai';
import { planFor } from '@/lib/cv/plans';

export const dynamic = 'force-dynamic';

/** Fresh plan info for the CV builder (read from the DB, not the JWT). */
export async function GET() {
  const ent = await getEntitlements();
  const limits = planFor(ent.isPro);
  return NextResponse.json({
    signedIn: ent.signedIn,
    plan: ent.plan,
    isPro: ent.isPro,
    isAdmin: ent.isAdmin,
    passUntil: ent.passUntil,
    name: ent.name,
    email: ent.email,
    aiAvailable: aiConfigured(),
    limits,
  });
}
