/**
 * Pro passes paid in Nepali rupees through Khalti or eSewa.
 *
 * Neither gateway offers recurring billing, so a payment buys a fixed number of
 * months of Pro (a "pass"). Passes stack: buying again extends the end date.
 * A payment is only trusted after a server-to-server check with the gateway
 * (Khalti lookup API, eSewa transaction status API), never from the redirect alone.
 *
 * Environment:
 *   KHALTI_SECRET_KEY        Khalti merchant "live secret key" (sandbox key while testing)
 *   ESEWA_PRODUCT_CODE       eSewa merchant/product code (EPAYTEST for the test merchant)
 *   ESEWA_SECRET_KEY         eSewa secret key used to sign the payment form
 *   LOCAL_PAYMENTS_ENV       "sandbox" to use the gateways' test servers (default: live)
 *   PRO_PASS_PRICES_NPR      "months:rupees" list, default "1:499,3:1299,12:3999"
 * Optional URL overrides (if a gateway moves a test server):
 *   KHALTI_API_BASE, ESEWA_FORM_URL, ESEWA_STATUS_URL
 */
import crypto from 'crypto';
import prisma from '@/lib/prisma';

export type LocalProvider = 'khalti' | 'esewa';

export interface PassPlan {
  months: number;
  /** Price in whole rupees. */
  amount: number;
}

export interface PublicLocalPayments {
  enabled: boolean;
  khalti: boolean;
  esewa: boolean;
  plans: PassPlan[];
}

const DEFAULT_PRICES = '1:499,3:1299,12:3999';
const PENDING_STATUSES = ['initiated', 'pending'];

// ---------------------------------------------------------------- config

function sandbox(): boolean {
  return (process.env.LOCAL_PAYMENTS_ENV || '').toLowerCase() === 'sandbox';
}

function khaltiBase(): string {
  if (process.env.KHALTI_API_BASE) return process.env.KHALTI_API_BASE.replace(/\/+$/, '');
  return sandbox() ? 'https://dev.khalti.com/api/v2' : 'https://khalti.com/api/v2';
}

function esewaTest(): boolean {
  return sandbox() || process.env.ESEWA_PRODUCT_CODE === 'EPAYTEST';
}

function esewaFormUrl(): string {
  if (process.env.ESEWA_FORM_URL) return process.env.ESEWA_FORM_URL;
  return esewaTest() ? 'https://rc-epay.esewa.com.np/api/epay/main/v2/form' : 'https://epay.esewa.com.np/api/epay/main/v2/form';
}

function esewaStatusUrl(): string {
  if (process.env.ESEWA_STATUS_URL) return process.env.ESEWA_STATUS_URL;
  return esewaTest()
    ? 'https://uat.esewa.com.np/api/epay/transaction/status/'
    : 'https://epay.esewa.com.np/api/epay/transaction/status/';
}

export function providerEnabled(provider: LocalProvider): boolean {
  if (provider === 'khalti') return !!process.env.KHALTI_SECRET_KEY;
  return !!process.env.ESEWA_PRODUCT_CODE && !!process.env.ESEWA_SECRET_KEY;
}

export function passPlans(): PassPlan[] {
  const raw = process.env.PRO_PASS_PRICES_NPR || DEFAULT_PRICES;
  const plans = raw
    .split(',')
    .map((part) => part.split(':').map((x) => parseInt(x.trim(), 10)))
    .filter(([m, a]) => Number.isFinite(m) && Number.isFinite(a) && m >= 1 && m <= 24 && a >= 10)
    .map(([months, amount]) => ({ months, amount }));
  const unique = plans.filter((p, i) => plans.findIndex((q) => q.months === p.months) === i);
  return unique.sort((a, b) => a.months - b.months);
}

export function planFor(months: number): PassPlan | null {
  return passPlans().find((p) => p.months === months) || null;
}

export function publicLocalPayments(): PublicLocalPayments {
  const khalti = providerEnabled('khalti');
  const esewa = providerEnabled('esewa');
  const plans = passPlans();
  return { enabled: (khalti || esewa) && plans.length > 0, khalti, esewa, plans };
}

export function passName(months: number): string {
  return `myCVpal Pro - ${months} month${months === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------- helpers

export class PaymentError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Adds calendar months, clamping to the last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

function esewaSign(message: string): string {
  return crypto.createHmac('sha256', process.env.ESEWA_SECRET_KEY || '').update(message).digest('base64');
}

async function fetchJson(url: string, init: RequestInit = {}): Promise<{ status: number; body: any }> {
  const res = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(15000) });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text.slice(0, 500) };
  }
  return { status: res.status, body };
}

function isMissingTable(err: any): boolean {
  return err?.code === 'P2021';
}

// ---------------------------------------------------------------- start a payment

export interface StartResult {
  /** Khalti: open this URL. */
  url?: string;
  /** eSewa: POST these fields to `action`. */
  action?: string;
  fields?: Record<string, string>;
}

export async function startPayment(opts: {
  provider: LocalProvider;
  months: number;
  user: { id: string; name: string | null; email: string | null };
  baseUrl: string;
}): Promise<StartResult> {
  const { provider, months, user, baseUrl } = opts;
  if (!providerEnabled(provider)) throw new PaymentError(`${provider === 'khalti' ? 'Khalti' : 'eSewa'} is not available right now.`, 503);
  const plan = planFor(months);
  if (!plan) throw new PaymentError('Please choose a valid plan.');

  let payment;
  try {
    const recent = await prisma.payment.count({
      where: { userId: user.id, created_at: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recent >= 10) throw new PaymentError('Too many payment attempts. Please wait a while and try again.', 429);
    payment = await prisma.payment.create({
      data: { userId: user.id, provider, amount: plan.amount, months: plan.months },
    });
  } catch (err: any) {
    if (err instanceof PaymentError) throw err;
    if (isMissingTable(err)) throw new PaymentError('Payments in NPR are not set up yet. Please try again later.', 503);
    throw err;
  }

  if (provider === 'khalti') {
    const customer: Record<string, string> = {};
    if (user.name) customer.name = user.name.slice(0, 60);
    if (user.email) customer.email = user.email;
    const { status, body } = await fetchJson(`${khaltiBase()}/epayment/initiate/`, {
      method: 'POST',
      headers: { Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        return_url: `${baseUrl}/api/payments/khalti/callback`,
        website_url: baseUrl,
        amount: plan.amount * 100, // paisa
        purchase_order_id: payment.id,
        purchase_order_name: passName(plan.months),
        ...(Object.keys(customer).length ? { customer_info: customer } : {}),
      }),
    });
    if (status !== 200 || !body?.pidx || !body?.payment_url) {
      console.error('Khalti initiate failed', status, JSON.stringify(body).slice(0, 500));
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'failed' } });
      throw new PaymentError('Could not open Khalti. Please try again in a moment.', 502);
    }
    await prisma.payment.update({ where: { id: payment.id }, data: { providerRef: body.pidx } });
    return { url: body.payment_url };
  }

  // eSewa ePay v2: the browser POSTs a signed form to eSewa.
  const productCode = process.env.ESEWA_PRODUCT_CODE!;
  const total = String(plan.amount);
  const fields: Record<string, string> = {
    amount: total,
    tax_amount: '0',
    total_amount: total,
    transaction_uuid: payment.id,
    product_code: productCode,
    product_service_charge: '0',
    product_delivery_charge: '0',
    success_url: `${baseUrl}/api/payments/esewa/callback`,
    failure_url: `${baseUrl}/api/payments/esewa/failure`,
    signed_field_names: 'total_amount,transaction_uuid,product_code',
  };
  fields.signature = esewaSign(`total_amount=${total},transaction_uuid=${payment.id},product_code=${productCode}`);
  return { action: esewaFormUrl(), fields };
}

// ---------------------------------------------------------------- confirm a payment

export type VerifyOutcome = 'paid' | 'pending' | 'cancelled' | 'failed' | 'refunded';

interface PaymentRow {
  id: string;
  userId: string;
  provider: string;
  status: string;
  amount: number;
  months: number;
  providerRef: string | null;
  startsAt?: Date | null;
  expiresAt?: Date | null;
}

/** What the gateway says about a payment, normalised across Khalti and eSewa. */
type GatewayState =
  | { state: 'complete'; amountOk: boolean; transactionId: string | null; reported: string }
  | { state: 'pending' | 'initiated' | 'refunded' | 'cancelled' | 'expired' | 'failed' | 'unknown' };

async function gatewayStatus(payment: PaymentRow): Promise<GatewayState> {
  if (payment.provider === 'khalti') {
    if (!payment.providerRef || !providerEnabled('khalti')) return { state: 'unknown' };
    const { status, body } = await fetchJson(`${khaltiBase()}/epayment/lookup/`, {
      method: 'POST',
      headers: { Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pidx: payment.providerRef }),
    });
    if (status !== 200 || !body?.status) {
      console.error('Khalti lookup failed', payment.id, status, JSON.stringify(body).slice(0, 300));
      return { state: 'unknown' };
    }
    const st = String(body.status);
    if (st === 'Completed') {
      return {
        state: 'complete',
        amountOk: Number(body.total_amount) === payment.amount * 100,
        transactionId: body.transaction_id || null,
        reported: `${body.total_amount} paisa`,
      };
    }
    if (st === 'Pending') return { state: 'pending' };
    if (st === 'Initiated') return { state: 'initiated' };
    if (/refund/i.test(st)) return { state: 'refunded' };
    if (/cancel/i.test(st)) return { state: 'cancelled' };
    if (st === 'Expired') return { state: 'expired' };
    return { state: 'failed' };
  }

  if (payment.provider === 'esewa') {
    if (!providerEnabled('esewa')) return { state: 'unknown' };
    const qs = new URLSearchParams({
      product_code: process.env.ESEWA_PRODUCT_CODE!,
      total_amount: String(payment.amount),
      transaction_uuid: payment.id,
    });
    const { status, body } = await fetchJson(`${esewaStatusUrl()}?${qs.toString()}`);
    if (status !== 200 || !body?.status) {
      console.error('eSewa status check failed', payment.id, status, JSON.stringify(body).slice(0, 300));
      return { state: 'unknown' };
    }
    const st = String(body.status).toUpperCase();
    if (st === 'COMPLETE') {
      const paidAmount = parseFloat(String(body.total_amount).replace(/,/g, ''));
      const sameTxn = !body.transaction_uuid || body.transaction_uuid === payment.id;
      return {
        state: 'complete',
        amountOk: sameTxn && Math.abs(paidAmount - payment.amount) < 0.001,
        transactionId: body.ref_id || null,
        reported: `Rs ${body.total_amount} for ${body.transaction_uuid || '?'}`,
      };
    }
    if (st === 'PENDING' || st === 'AMBIGUOUS') return { state: 'pending' };
    if (st === 'FULL_REFUND' || st === 'PARTIAL_REFUND') return { state: 'refunded' };
    // CANCELED, or NOT_FOUND: the user never finished on eSewa.
    return { state: 'cancelled' };
  }

  // Manual passes (added by an admin) have no gateway to ask.
  return { state: 'unknown' };
}

/** Ask the gateway what happened to a payment and record the answer. Safe to call repeatedly. */
export async function verifyPayment(payment: PaymentRow): Promise<VerifyOutcome> {
  if (payment.status === 'paid') return 'paid';
  const g = await gatewayStatus(payment);
  switch (g.state) {
    case 'complete':
      if (!g.amountOk) {
        console.error(`${payment.provider} amount mismatch for ${payment.id}: got ${g.reported}, expected Rs ${payment.amount}`);
        return setStatus(payment.id, 'failed', 'failed');
      }
      return markPaid(payment, g.transactionId);
    case 'pending':
      return setStatus(payment.id, 'pending', 'pending');
    case 'initiated':
      return setStatus(payment.id, 'initiated', 'pending');
    case 'refunded':
      return setStatus(payment.id, 'refunded', 'refunded');
    case 'cancelled':
      return setStatus(payment.id, 'cancelled', 'cancelled');
    case 'expired':
      return setStatus(payment.id, 'expired', 'failed');
    case 'failed':
      return setStatus(payment.id, 'failed', 'failed');
    default:
      // Gateway unreachable or not configured: leave the payment as it is.
      return 'pending';
  }
}

async function setStatus<T extends VerifyOutcome>(id: string, status: string, outcome?: T): Promise<T> {
  await prisma.payment.updateMany({ where: { id, status: { not: 'paid' } }, data: { status } });
  return (outcome || 'failed') as T;
}

/** Record a confirmed payment and extend the user's pass. Idempotent. */
async function markPaid(payment: PaymentRow, transactionId: string | null): Promise<'paid'> {
  const latest = await prisma.payment.findFirst({
    where: { userId: payment.userId, status: 'paid', expiresAt: { gt: new Date() } },
    orderBy: { expiresAt: 'desc' },
    select: { expiresAt: true },
  });
  const startsAt = latest?.expiresAt && latest.expiresAt > new Date() ? latest.expiresAt : new Date();
  const expiresAt = addMonths(startsAt, payment.months);
  const res = await prisma.payment.updateMany({
    where: { id: payment.id, status: { not: 'paid' } },
    data: { status: 'paid', transactionId, startsAt, expiresAt },
  });
  if (res.count === 1) console.log(`NPR pass ${payment.id} paid via ${payment.provider}: user ${payment.userId} Pro until ${expiresAt.toISOString()}`);
  return 'paid';
}

/** Find a Khalti payment by its pidx. */
export async function findKhaltiPayment(pidx: string) {
  return prisma.payment.findFirst({ where: { provider: 'khalti', providerRef: pidx } });
}

export async function findPayment(id: string, provider: LocalProvider) {
  return prisma.payment.findFirst({ where: { id, provider } });
}

/**
 * Decode the `data` parameter eSewa adds to success_url (base64 JSON) and
 * check its signature. The status API stays the source of truth.
 */
export function decodeEsewaData(data: string): { transactionUuid: string | null; signatureValid: boolean } {
  try {
    const json = Buffer.from(data, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    const names = String(parsed.signed_field_names || '').split(',').filter(Boolean);
    // Use the raw text of each value so number formatting (e.g. 1000.0) is kept as eSewa signed it.
    const raw = (field: string) => {
      const m = json.match(new RegExp(`"${field}"\\s*:\\s*("((?:[^"\\\\]|\\\\.)*)"|[^,}\\s]+)`));
      return m ? (m[2] !== undefined ? m[2] : m[1]) : '';
    };
    const message = names.map((n) => `${n}=${raw(n)}`).join(',');
    const signatureValid = !!parsed.signature && names.length > 0 && esewaSign(message) === parsed.signature;
    return { transactionUuid: typeof parsed.transaction_uuid === 'string' ? parsed.transaction_uuid : null, signatureValid };
  } catch {
    return { transactionUuid: null, signatureValid: false };
  }
}

/**
 * Re-check this user's unfinished payments from the last 24 hours (e.g. the
 * browser closed before returning from the gateway). Returns how many became paid.
 */
export async function refreshRecentPayments(userId: string): Promise<number> {
  let rows: PaymentRow[] = [];
  try {
    rows = await prisma.payment.findMany({
      where: {
        userId,
        status: { in: PENDING_STATUSES },
        created_at: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      orderBy: { created_at: 'desc' },
      take: 3,
    });
  } catch (err: any) {
    if (!isMissingTable(err)) console.error('refreshRecentPayments failed:', err?.message || err);
    return 0;
  }
  let paid = 0;
  for (const row of rows) {
    try {
      if ((await verifyPayment(row)) === 'paid') paid++;
    } catch (err) {
      console.error('Payment re-check failed', row.id, (err as Error).message);
    }
  }
  return paid;
}

export interface PaymentHistoryItem {
  id: string;
  provider: string;
  amount: number;
  months: number;
  status: string;
  created_at: string;
  expiresAt: string | null;
}

export async function paymentHistory(userId: string): Promise<PaymentHistoryItem[]> {
  try {
    const rows = await prisma.payment.findMany({
      where: { userId, status: { in: ['paid', 'pending', 'refunded'] } },
      orderBy: { created_at: 'desc' },
      take: 10,
    });
    return rows.map((r) => ({
      id: r.id,
      provider: r.provider,
      amount: r.amount,
      months: r.months,
      status: r.status,
      created_at: r.created_at.toISOString(),
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- admin tools

export const PROVIDER_LABELS: Record<string, string> = { khalti: 'Khalti', esewa: 'eSewa', manual: 'Added by admin' };

export type AdminStatusFilter = 'all' | 'paid' | 'pending' | 'failed' | 'refunded';

const STATUS_GROUPS: Record<Exclude<AdminStatusFilter, 'all'>, string[]> = {
  paid: ['paid'],
  pending: PENDING_STATUSES,
  failed: ['failed', 'expired', 'cancelled'],
  refunded: ['refunded'],
};

export interface AdminPaymentRow {
  id: string;
  email: string;
  name: string | null;
  provider: string;
  status: string;
  amount: number;
  months: number;
  providerRef: string | null;
  transactionId: string | null;
  created_at: string;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
}

export interface AdminPaymentSummary {
  revenue30: number;
  revenueAll: number;
  byProvider30: Record<string, number>;
  paidCount30: number;
  activePasses: number;
  pending24h: number;
}

/** Recent payments for the admin panel, newest first. Returns null if the Payment table is missing. */
export async function adminPaymentList(opts: { query?: string; status?: AdminStatusFilter }): Promise<{
  rows: AdminPaymentRow[];
  summary: AdminPaymentSummary;
} | null> {
  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const q = (opts.query || '').trim().slice(0, 120);
  const where: any = {};
  if (opts.status && opts.status !== 'all') where.status = { in: STATUS_GROUPS[opts.status] };
  if (q) {
    where.OR = [
      { id: q },
      { providerRef: q },
      { transactionId: q },
      { user: { email: { contains: q } } },
      { user: { name: { contains: q } } },
    ];
  }
  try {
    const [rows, all, recent, active, pending] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: 100,
        include: { user: { select: { email: true, name: true } } },
      }),
      prisma.payment.aggregate({ where: { status: 'paid' }, _sum: { amount: true } }),
      prisma.payment.groupBy({
        by: ['provider'],
        where: { status: 'paid', created_at: { gte: since30 } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payment.findMany({
        where: { status: 'paid', expiresAt: { gt: now } },
        distinct: ['userId'],
        select: { userId: true },
      }),
      prisma.payment.count({
        where: { status: { in: PENDING_STATUSES }, created_at: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
      }),
    ]);
    const byProvider30: Record<string, number> = {};
    let revenue30 = 0;
    let paidCount30 = 0;
    for (const g of recent) {
      byProvider30[g.provider] = g._sum.amount || 0;
      revenue30 += g._sum.amount || 0;
      paidCount30 += g._count._all;
    }
    return {
      rows: rows.map((r) => ({
        id: r.id,
        email: r.user.email,
        name: r.user.name,
        provider: r.provider,
        status: r.status,
        amount: r.amount,
        months: r.months,
        providerRef: r.providerRef,
        transactionId: r.transactionId,
        created_at: r.created_at.toISOString(),
        startsAt: r.startsAt ? r.startsAt.toISOString() : null,
        expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
        active: r.status === 'paid' && !!r.expiresAt && r.expiresAt > now,
      })),
      summary: {
        revenue30,
        revenueAll: all._sum.amount || 0,
        byProvider30,
        paidCount30,
        activePasses: active.length,
        pending24h: pending,
      },
    };
  } catch (err: any) {
    if (isMissingTable(err)) return null;
    throw err;
  }
}

/**
 * Admin "re-check": ask the gateway again. Unfinished payments are verified as
 * usual; a paid payment that the gateway now reports as refunded loses its Pro time.
 */
export async function adminRecheck(id: string): Promise<{ status: string; changed: boolean }> {
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) throw new PaymentError('Payment not found.', 404);
  if (payment.provider === 'manual') return { status: payment.status, changed: false };
  if (payment.status !== 'paid') {
    await verifyPayment(payment);
  } else {
    const g = await gatewayStatus(payment);
    if (g.state === 'refunded') await refundPass(payment.id);
  }
  const after = await prisma.payment.findUnique({ where: { id }, select: { status: true } });
  return { status: after?.status || payment.status, changed: after?.status !== payment.status };
}

/**
 * Mark a paid pass as refunded and take away the Pro time it gave. Passes bought
 * after it were stacked on its end date, so they move earlier by the time removed.
 */
export async function refundPass(id: string): Promise<{ status: string; shiftedPasses: number }> {
  return prisma.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id } });
    if (!p) throw new PaymentError('Payment not found.', 404);
    if (p.status !== 'paid') {
      if (p.status === 'refunded') return { status: 'refunded', shiftedPasses: 0 };
      throw new PaymentError('Only paid payments can be refunded.', 400);
    }
    const now = new Date();
    let shifted = 0;
    if (p.expiresAt && p.expiresAt > now) {
      const from = p.startsAt && p.startsAt > now ? p.startsAt : now;
      const removeMs = p.expiresAt.getTime() - from.getTime();
      const later = await tx.payment.findMany({
        where: { userId: p.userId, status: 'paid', id: { not: p.id }, startsAt: { gte: p.expiresAt } },
      });
      for (const l of later) {
        await tx.payment.update({
          where: { id: l.id },
          data: {
            startsAt: l.startsAt ? new Date(l.startsAt.getTime() - removeMs) : l.startsAt,
            expiresAt: l.expiresAt ? new Date(l.expiresAt.getTime() - removeMs) : l.expiresAt,
          },
        });
        shifted++;
      }
    }
    await tx.payment.update({ where: { id: p.id }, data: { status: 'refunded' } });
    console.log(`NPR pass ${p.id} refunded: user ${p.userId}, ${shifted} later pass(es) moved earlier`);
    return { status: 'refunded', shiftedPasses: shifted };
  });
}

/**
 * Give a user Pro for some months without a gateway, e.g. after a bank
 * transfer or cash payment, or as a goodwill gesture. Stacks like a paid pass.
 */
export async function grantManualPass(opts: {
  email: string;
  months: number;
  amount: number;
  note: string;
  adminEmail: string;
}): Promise<{ id: string; expiresAt: string }> {
  const months = Math.round(Number(opts.months));
  const amount = Math.round(Number(opts.amount) || 0);
  if (!(months >= 1 && months <= 24)) throw new PaymentError('Months must be between 1 and 24.', 400);
  if (!(amount >= 0 && amount <= 1_000_000)) throw new PaymentError('Amount must be between Rs 0 and Rs 10,00,000.', 400);
  const user = await prisma.user.findUnique({ where: { email: opts.email.trim().toLowerCase() } })
    || await prisma.user.findFirst({ where: { email: opts.email.trim() } });
  if (!user) throw new PaymentError('No user with that email.', 404);
  const row = await prisma.payment.create({
    data: {
      userId: user.id,
      provider: 'manual',
      amount,
      months,
      currency: 'NPR',
      providerRef: opts.note.trim().slice(0, 190) || null,
    },
  });
  await markPaid(row, `admin ${opts.adminEmail}`.slice(0, 190));
  const done = await prisma.payment.findUnique({ where: { id: row.id }, select: { expiresAt: true } });
  return { id: row.id, expiresAt: done!.expiresAt!.toISOString() };
}

/** Users (by id) with an active pass, and its end date. Empty if the table is missing. */
export async function activePassesFor(userIds: string[]): Promise<Record<string, string>> {
  if (userIds.length === 0) return {};
  try {
    const rows = await prisma.payment.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds }, status: 'paid', expiresAt: { gt: new Date() } },
      _max: { expiresAt: true },
    });
    const out: Record<string, string> = {};
    for (const r of rows) if (r._max.expiresAt) out[r.userId] = r._max.expiresAt.toISOString();
    return out;
  } catch {
    return {};
  }
}
