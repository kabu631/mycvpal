import { NextRequest, NextResponse } from 'next/server';
import { appUrl } from '@/lib/billing';

export const dynamic = 'force-dynamic';

/** eSewa's failure_url: the customer cancelled or the payment failed. */
export async function GET(request: NextRequest) {
  // The billing page re-checks the user's unfinished payments, so nothing is lost if this was wrong.
  return NextResponse.redirect(`${appUrl(request)}/dashboard/settings/billing?payment=cancelled`, 303);
}
