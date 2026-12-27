import { NextRequest, NextResponse } from 'next/server';
import { getEntitlements } from '@/lib/entitlements';
import { appUrl } from '@/lib/billing';
import { PaymentError, startPayment, type LocalProvider } from '@/lib/nepal-payments';

export const runtime = 'nodejs';

/**
 * POST { provider: 'khalti' | 'esewa', months: number }
 *  → Khalti: { url }                 (open it)
 *  → eSewa:  { action, fields }      (POST the fields to action as a form)
 */
export async function POST(request: NextRequest) {
  const ent = await getEntitlements();
  if (!ent.signedIn || !ent.userId) {
    return NextResponse.json({ error: 'Please sign in to upgrade.' }, { status: 401 });
  }
  if (ent.isAdmin) {
    return NextResponse.json({ error: 'Admin accounts already include every Pro feature.' }, { status: 400 });
  }
  if (ent.hasSubscription) {
    return NextResponse.json(
      { error: 'You already have a Pro subscription. Manage it from the billing page.', manage: true },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const provider = body?.provider as LocalProvider;
  const months = Number(body?.months);
  if (provider !== 'khalti' && provider !== 'esewa') {
    return NextResponse.json({ error: 'Unknown payment method.' }, { status: 400 });
  }

  try {
    const result = await startPayment({
      provider,
      months,
      user: { id: ent.userId, name: ent.name, email: ent.email },
      baseUrl: appUrl(request),
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PaymentError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('NPR payment start failed:', err);
    return NextResponse.json({ error: 'Could not start the payment. Please try again.' }, { status: 500 });
  }
}
