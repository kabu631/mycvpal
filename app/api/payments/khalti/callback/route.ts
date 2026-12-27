import { NextRequest, NextResponse } from 'next/server';
import { appUrl } from '@/lib/billing';
import { findKhaltiPayment, verifyPayment } from '@/lib/nepal-payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Khalti sends the customer back here with ?pidx=…&status=….
 * The query string is not trusted: the payment is confirmed with Khalti's lookup API.
 */
export async function GET(request: NextRequest) {
  const billing = `${appUrl(request)}/dashboard/settings/billing`;
  const pidx = request.nextUrl.searchParams.get('pidx') || '';
  if (!/^[A-Za-z0-9_-]{6,100}$/.test(pidx)) return NextResponse.redirect(`${billing}?payment=failed`, 303);

  try {
    const payment = await findKhaltiPayment(pidx);
    if (!payment) return NextResponse.redirect(`${billing}?payment=failed`, 303);
    const outcome = await verifyPayment(payment);
    return NextResponse.redirect(`${billing}?payment=${outcome}`, 303);
  } catch (err) {
    console.error('Khalti callback failed:', err);
    return NextResponse.redirect(`${billing}?payment=pending`, 303);
  }
}
