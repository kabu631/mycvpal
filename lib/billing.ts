/**
 * Server-side billing configuration and helpers (Stripe).
 *
 * Price IDs come from environment variables, never from the browser, so a
 * user cannot start a checkout for an arbitrary price:
 *
 *   STRIPE_SECRET_KEY         sk_live_... / sk_test_...
 *   STRIPE_WEBHOOK_SECRET     whsec_...
 *   STRIPE_PRICE_PRO_MONTHLY  price_...  (recurring, monthly)
 *   STRIPE_PRICE_PRO_ANNUAL   price_...  (recurring, yearly; optional)
 *
 * No schema change is needed: the user id travels in the checkout/subscription
 * metadata, and the Stripe customer is found by the account e-mail.
 */
import Stripe from 'stripe';
import { unstable_cache } from 'next/cache';
import prisma from '@/lib/prisma';

export { formatMoney } from '@/lib/money';

export type BillingInterval = 'monthly' | 'annual';

/** Stripe subscription statuses that mean "the customer has paid access". */
const ACTIVE_STATUSES: Stripe.Subscription.Status[] = ['active', 'trialing', 'past_due'];
/** Statuses after which access ends. */
const ENDED_STATUSES: Stripe.Subscription.Status[] = ['canceled', 'unpaid', 'incomplete_expired'];

export const PRO_SCANS_LIMIT = 999999;
export const FREE_SCANS_LIMIT = 10;

let stripeClient: Stripe | null = null;

/** The Stripe client, or null when STRIPE_SECRET_KEY is not set. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) {
    const config: ConstructorParameters<typeof Stripe>[1] & Record<string, unknown> = { apiVersion: '2022-11-15' as any };
    // Optional, for local testing against stripe-mock or a similar server.
    if (process.env.STRIPE_API_BASE) {
      const u = new URL(process.env.STRIPE_API_BASE);
      config.host = u.hostname;
      config.port = u.port || (u.protocol === 'http:' ? 80 : 443);
      config.protocol = u.protocol === 'http:' ? 'http' : 'https';
    }
    stripeClient = new Stripe(key, config);
  }
  return stripeClient;
}

export function proPriceId(interval: BillingInterval): string | null {
  const id = interval === 'annual' ? process.env.STRIPE_PRICE_PRO_ANNUAL : process.env.STRIPE_PRICE_PRO_MONTHLY;
  return id && id.startsWith('price_') ? id : null;
}

/** Which interval a configured price id belongs to (null if it is not one of ours). */
export function intervalForPrice(priceId: string | null | undefined): BillingInterval | null {
  if (!priceId) return null;
  if (priceId === proPriceId('monthly')) return 'monthly';
  if (priceId === proPriceId('annual')) return 'annual';
  return null;
}

export function billingEnabled(): boolean {
  return !!getStripe() && !!proPriceId('monthly');
}

export function appUrl(request?: Request): string {
  const fromEnv = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/+$/, '');
  if (fromEnv) return fromEnv;
  if (request) return new URL(request.url).origin;
  return 'http://localhost:3000';
}

export interface PriceDisplay {
  /** Amount per month in major units (annual prices are divided by 12). */
  perMonth: number;
  /** Full amount charged per billing period, in major units. */
  charged: number;
  currency: string;
}

export interface PublicBilling {
  enabled: boolean;
  annualAvailable: boolean;
  monthly: PriceDisplay;
  annual: PriceDisplay;
}

const DEFAULT_MONTHLY: PriceDisplay = { perMonth: 9, charged: 9, currency: 'usd' };
const DEFAULT_ANNUAL: PriceDisplay = { perMonth: 7.2, charged: 86.4, currency: 'usd' };

function toDisplay(price: Stripe.Price | null, fallback: PriceDisplay): PriceDisplay {
  if (!price || price.unit_amount == null) return fallback;
  const decimals = ZERO_DECIMAL.has(price.currency.toLowerCase()) ? 0 : 2;
  const charged = price.unit_amount / Math.pow(10, decimals);
  const interval = price.recurring?.interval;
  const count = price.recurring?.interval_count || 1;
  const months = interval === 'year' ? 12 * count : interval === 'month' ? count : interval === 'week' ? count / 4.345 : 1;
  return { perMonth: Math.round((charged / months) * 100) / 100, charged, currency: price.currency };
}

const ZERO_DECIMAL = new Set(['bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf']);

const loadPrices = unstable_cache(
  async (monthlyId: string, annualId: string) => {
    const stripe = getStripe();
    if (!stripe) return { monthly: null, annual: null };
    const get = async (id: string) => {
      if (!id) return null;
      try {
        return await stripe.prices.retrieve(id);
      } catch (err) {
        console.error(`Could not load Stripe price ${id}:`, (err as Error).message);
        return null;
      }
    };
    const [monthly, annual] = await Promise.all([get(monthlyId), get(annualId)]);
    return { monthly, annual };
  },
  ['stripe-pro-prices'],
  { revalidate: 3600 }
);

/** Prices and availability that are safe to send to the browser. */
export async function publicBilling(): Promise<PublicBilling> {
  const monthlyId = proPriceId('monthly') || '';
  const annualId = proPriceId('annual') || '';
  const enabled = billingEnabled();
  const prices = enabled ? await loadPrices(monthlyId, annualId) : { monthly: null, annual: null };
  return {
    enabled,
    annualAvailable: enabled && !!annualId,
    monthly: toDisplay(prices.monthly, DEFAULT_MONTHLY),
    annual: toDisplay(prices.annual, DEFAULT_ANNUAL),
  };
}

/** The Stripe customer for an e-mail address, if one exists (most recent first). */
export async function findCustomerByEmail(stripe: Stripe, email: string): Promise<Stripe.Customer | null> {
  const list = await stripe.customers.list({ email: email.trim(), limit: 1 });
  return list.data[0] || null;
}

/** True when the customer has any subscription that still grants access. */
export async function customerHasActiveSubscription(stripe: Stripe, customerId: string, excludeId?: string): Promise<boolean> {
  const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 20 });
  return subs.data.some((s) => s.id !== excludeId && ACTIVE_STATUSES.includes(s.status));
}

export function subscriptionGrantsAccess(status: Stripe.Subscription.Status): boolean {
  return ACTIVE_STATUSES.includes(status);
}

export function subscriptionEnded(status: Stripe.Subscription.Status): boolean {
  return ENDED_STATUSES.includes(status);
}

/**
 * Resolve our user from a Stripe object: metadata.userId first, then the
 * customer's e-mail. Returns null when no account matches.
 */
export async function resolveUserId(
  stripe: Stripe,
  opts: { userId?: string | null; customer?: string | Stripe.Customer | Stripe.DeletedCustomer | null; email?: string | null }
): Promise<string | null> {
  if (opts.userId) {
    const byId = await prisma.user.findUnique({ where: { id: opts.userId }, select: { id: true } });
    if (byId) return byId.id;
  }
  let email = opts.email || null;
  if (!email && opts.customer) {
    if (typeof opts.customer === 'string') {
      const c = await stripe.customers.retrieve(opts.customer);
      if (!(c as Stripe.DeletedCustomer).deleted) email = (c as Stripe.Customer).email;
    } else if (!(opts.customer as Stripe.DeletedCustomer).deleted) {
      email = (opts.customer as Stripe.Customer).email;
    }
  }
  if (!email) return null;
  // MySQL's default collation compares e-mails case-insensitively.
  const byEmail = await prisma.user.findFirst({ where: { email: email.trim() }, select: { id: true } });
  return byEmail?.id || null;
}

export async function grantPro(userId: string, plan = 'pro') {
  await prisma.user.update({
    where: { id: userId },
    data: { plan: plan === 'team' ? 'team' : 'pro', scans_limit: PRO_SCANS_LIMIT },
  });
}

export async function revokePro(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { plan: 'free', scans_limit: FREE_SCANS_LIMIT },
  });
}

/**
 * Upgrade straight from a finished Checkout Session. Used by the webhook and
 * by the billing page right after the redirect back from Stripe, so the user
 * sees Pro immediately even if the webhook is slow or not set up yet.
 */
export async function fulfillCheckoutSession(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  expectedUserId?: string
): Promise<{ upgraded: boolean; userId: string | null; reason?: string }> {
  if (session.mode !== 'subscription') return { upgraded: false, userId: null, reason: 'not a subscription checkout' };
  if (session.status && session.status !== 'complete') return { upgraded: false, userId: null, reason: `checkout ${session.status}` };
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    return { upgraded: false, userId: null, reason: `payment ${session.payment_status}` };
  }
  const claimed = session.metadata?.userId || session.client_reference_id || null;
  if (expectedUserId && claimed && claimed !== expectedUserId) {
    return { upgraded: false, userId: null, reason: 'session belongs to another account' };
  }
  const userId = await resolveUserId(stripe, {
    userId: claimed,
    customer: session.customer,
    email: session.customer_details?.email || session.customer_email,
  });
  if (!userId) return { upgraded: false, userId: null, reason: 'no matching account' };
  if (expectedUserId && userId !== expectedUserId) return { upgraded: false, userId, reason: 'session belongs to another account' };

  // Make sure the subscription is still live (it may have been cancelled since).
  if (session.subscription) {
    const sub =
      typeof session.subscription === 'string'
        ? await stripe.subscriptions.retrieve(session.subscription)
        : session.subscription;
    if (!subscriptionGrantsAccess(sub.status)) return { upgraded: false, userId, reason: `subscription ${sub.status}` };
  }
  await grantPro(userId, session.metadata?.plan || 'pro');
  return { upgraded: true, userId };
}
