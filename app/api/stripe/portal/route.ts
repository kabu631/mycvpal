import { NextRequest, NextResponse } from 'next/server';
import { getEntitlements } from '@/lib/entitlements';
import { appUrl, findCustomerByEmail, getStripe } from '@/lib/billing';

export const runtime = 'nodejs';

/**
 * POST → { url } for the Stripe Customer Portal, where the user can update
 * their card, download invoices, switch monthly/yearly or cancel.
 * Turn the portal on once in Stripe: Settings → Billing → Customer portal.
 */
export async function POST(request: NextRequest) {
  try {
    const ent = await getEntitlements();
    if (!ent.signedIn || !ent.email) {
      return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
    }
    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ error: 'Online billing is not available yet.' }, { status: 503 });
    }
    const customer = await findCustomerByEmail(stripe, ent.email);
    if (!customer) {
      return NextResponse.json(
        { error: 'No payments were found for this e-mail. If you paid with another address, contact support.' },
        { status: 404 }
      );
    }
    const portal = await stripe.billingPortal.sessions.create({
      customer: customer.id,
      return_url: `${appUrl(request)}/dashboard/settings/billing`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    console.error('Stripe portal error:', error);
    return NextResponse.json({ error: 'Could not open the billing portal. Please try again.' }, { status: 500 });
  }
}
