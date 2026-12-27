import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getEntitlements } from '@/lib/entitlements';
import {
  appUrl,
  findCustomerByEmail,
  customerHasActiveSubscription,
  getStripe,
  intervalForPrice,
  proPriceId,
  type BillingInterval,
} from '@/lib/billing';

export const runtime = 'nodejs';

/**
 * POST { interval: 'monthly' | 'annual' }  → { success, url }
 *
 * The price is chosen on the server from STRIPE_PRICE_PRO_* env vars. A
 * legacy { priceId } body is accepted only if it is one of those prices.
 */
export async function POST(request: NextRequest) {
  try {
    const ent = await getEntitlements();
    if (!ent.signedIn || !ent.userId || !ent.email) {
      return NextResponse.json({ error: 'Please sign in to upgrade.' }, { status: 401 });
    }

    const stripe = getStripe();
    if (!stripe || !proPriceId('monthly')) {
      return NextResponse.json(
        { error: 'Online payments are not available yet. Please try again later or contact support.' },
        { status: 503 }
      );
    }

    if (ent.isAdmin) {
      return NextResponse.json({ error: 'Admin accounts already include every Pro feature.' }, { status: 400 });
    }
    if (ent.isPro && !ent.hasSubscription && ent.passUntil) {
      return NextResponse.json(
        { error: 'You already have Pro from a Khalti/eSewa payment. You can extend it on the billing page.', manage: false },
        { status: 409 }
      );
    }
    if (ent.isPro) {
      return NextResponse.json(
        { error: 'You already have Pro. Use "Manage subscription" on the billing page to change your plan.', manage: true },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => ({}));
    let interval: BillingInterval = body?.interval === 'annual' ? 'annual' : 'monthly';
    if (typeof body?.priceId === 'string' && !body?.interval) {
      const fromPrice = intervalForPrice(body.priceId);
      if (!fromPrice) return NextResponse.json({ error: 'Unknown plan.' }, { status: 400 });
      interval = fromPrice;
    }
    const priceId = proPriceId(interval);
    if (!priceId) {
      return NextResponse.json({ error: 'Yearly billing is not available right now. Please choose monthly.' }, { status: 400 });
    }

    // Re-use the customer from an earlier purchase so the billing portal shows one history.
    const existing = await findCustomerByEmail(stripe, ent.email);
    if (existing && (await customerHasActiveSubscription(stripe, existing.id))) {
      return NextResponse.json(
        {
          error: 'This e-mail already has an active subscription. Open "Manage subscription" on the billing page, or wait a minute if you have just paid.',
          manage: true,
        },
        { status: 409 }
      );
    }

    const base = appUrl(request);
    const metadata = { userId: ent.userId, plan: 'pro', interval };
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: ent.userId,
      metadata,
      subscription_data: { metadata },
      allow_promotion_codes: true,
      success_url: `${base}/dashboard/settings/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/pricing?checkout=cancel`,
    };
    if (existing) params.customer = existing.id;
    else params.customer_email = ent.email;

    const checkoutSession = await stripe.checkout.sessions.create(params);

    return NextResponse.json({ success: true, url: checkoutSession.url });
  } catch (error: unknown) {
    console.error('Stripe checkout session creation error:', error);
    return NextResponse.json(
      { error: 'Could not start the payment page. Please try again in a moment.' },
      { status: 500 }
    );
  }
}
