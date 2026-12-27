import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import {
  customerHasActiveSubscription,
  fulfillCheckoutSession,
  getStripe,
  grantPro,
  resolveUserId,
  revokePro,
  subscriptionEnded,
  subscriptionGrantsAccess,
} from '@/lib/billing';

export const runtime = 'nodejs';

/**
 * Stripe webhook. Subscribe these events in the Stripe dashboard:
 *   checkout.session.completed, checkout.session.async_payment_succeeded,
 *   customer.subscription.created, customer.subscription.updated,
 *   customer.subscription.deleted
 */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  const sig = request.headers.get('stripe-signature');

  if (!stripe || !webhookSecret) {
    console.error('Stripe webhook received but STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET are not set.');
    return NextResponse.json({ error: 'Webhook not configured.' }, { status: 503 });
  }
  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header.' }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', (err as Error).message);
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object as Stripe.Checkout.Session;
        const result = await fulfillCheckoutSession(stripe, session);
        console.log(`Stripe ${event.type} ${session.id}: ${result.upgraded ? `upgraded ${result.userId}` : `skipped (${result.reason})`}`);
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        // Events can arrive out of order, so act on the subscription's current state.
        const fromEvent = event.data.object as Stripe.Subscription;
        const sub =
          event.type === 'customer.subscription.deleted' ? fromEvent : await stripe.subscriptions.retrieve(fromEvent.id);
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
        const userId = await resolveUserId(stripe, { userId: sub.metadata?.userId, customer: sub.customer });
        if (!userId) {
          console.warn(`Stripe ${event.type} ${sub.id}: no matching account for customer ${customerId}.`);
          break;
        }

        if (event.type !== 'customer.subscription.deleted' && subscriptionGrantsAccess(sub.status)) {
          await grantPro(userId, sub.metadata?.plan || 'pro');
          console.log(`Stripe ${event.type} ${sub.id}: ${sub.status}, user ${userId} has Pro.`);
        } else if (event.type === 'customer.subscription.deleted' || subscriptionEnded(sub.status)) {
          // Keep Pro if the customer still has another live subscription.
          if (await customerHasActiveSubscription(stripe, customerId, sub.id)) {
            console.log(`Stripe ${event.type} ${sub.id}: ended, but customer has another active subscription.`);
          } else {
            await revokePro(userId);
            console.log(`Stripe ${event.type} ${sub.id}: ${sub.status}, user ${userId} moved to Free.`);
          }
        }
        // 'incomplete' (first payment pending) changes nothing.
        break;
      }

      default:
        break;
    }
  } catch (error) {
    // A 500 makes Stripe retry the event later (e.g. if the database was briefly down).
    console.error(`Stripe webhook ${event.type} failed:`, error);
    return NextResponse.json({ error: 'Webhook handler failed.' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
