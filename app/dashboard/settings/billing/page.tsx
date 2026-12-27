import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CreditCard, CheckCircle, HelpCircle, ShieldCheck, Crown, PartyPopper, Clock, XCircle } from 'lucide-react';
import prisma from '@/lib/prisma';
import { getEntitlements } from '@/lib/entitlements';
import { fulfillCheckoutSession, formatMoney, getStripe, publicBilling } from '@/lib/billing';
import { paymentHistory, publicLocalPayments, refreshRecentPayments } from '@/lib/nepal-payments';
import LocalPay from '@/components/billing/LocalPay';
import { formatNpr } from '@/lib/money';
import BillingClientButton, { ManageSubscriptionButton } from './billing-client-btn';

export const metadata: Metadata = { title: 'Subscription & Billing - myCVpal' };
export const dynamic = 'force-dynamic';

const FREE_FEATURES = [
  'CV Builder with live preview',
  '3 ATS templates (Classic, Simple, Nova), PDF download',
  '10 free Word (.docx) CV templates',
  'CV score & job-keyword match',
  '1 saved CV · 10 AI ATS scans',
];

const PRO_FEATURES = [
  'AI CV writer from your old CV or notes',
  'AI rewrite of summary & bullet points',
  'One-click tailoring to each job advert',
  '8 premium templates incl. photo designs, no footer',
  'Word (.docx), LaTeX & Overleaf export',
  'Unlimited ATS scans & saved CVs',
  'AI cover letters & interview prep',
];

/** If we were sent back from Stripe Checkout, activate Pro right away (the webhook does the same). */
async function confirmCheckout(sessionId: string | undefined, userId: string): Promise<'activated' | 'pending' | null> {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  const stripe = getStripe();
  if (!stripe) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const result = await fulfillCheckoutSession(stripe, session, userId);
    return result.upgraded ? 'activated' : 'pending';
  } catch (err) {
    console.error('Could not confirm checkout session:', (err as Error).message);
    return 'pending';
  }
}

export default async function BillingSettingsPage({
  searchParams,
}: {
  searchParams: { checkout?: string; session_id?: string; payment?: string };
}) {
  let ent = await getEntitlements();
  if (!ent.signedIn || !ent.userId) redirect('/login?next=/dashboard/settings/billing');

  // Confirm Khalti / eSewa payments the browser never came back from.
  if ((await refreshRecentPayments(ent.userId)) > 0) ent = await getEntitlements();

  const checkoutState =
    searchParams.checkout === 'success' && !ent.isPro ? await confirmCheckout(searchParams.session_id, ent.userId!) : null;
  if (checkoutState === 'activated') ent = await getEntitlements();
  const justUpgraded = searchParams.checkout === 'success' && ent.isPro && !ent.isAdmin;

  const [userDoc, billing, history] = await Promise.all([
    prisma.user.findUnique({ where: { id: ent.userId! }, select: { scans_used: true, scans_limit: true } }),
    publicBilling(),
    paymentHistory(ent.userId!),
  ]);
  const local = publicLocalPayments();

  const isAdmin = ent.isAdmin;
  const isPaid = ent.isPro && !isAdmin;
  const isSubscriber = ent.hasSubscription && !isAdmin;
  const hasPass = !!ent.passUntil && !isSubscriber && !isAdmin;
  const passUntil = ent.passUntil ? formatDate(ent.passUntil) : '';
  const payment = searchParams.payment || '';
  const npr1 = local.plans.find((p) => p.months === 1) || local.plans[0];
  // Headline Pro price: Stripe (USD) when set up, otherwise the NPR monthly pass.
  const showNpr = !billing.enabled && local.enabled && !!npr1;
  const headlinePrice = showNpr ? formatNpr(Math.round(npr1.amount / npr1.months)) : null;
  const scansUsed = userDoc?.scans_used || 0;
  const scansLimit = userDoc?.scans_limit || 10;
  const scansRemaining = Math.max(0, scansLimit - scansUsed);

  const monthly = formatMoney(billing.monthly.perMonth, billing.monthly.currency);
  const annualPerMonth = formatMoney(billing.annual.perMonth, billing.annual.currency);
  const annualCharged = formatMoney(billing.annual.charged, billing.annual.currency);
  const savePct =
    billing.monthly.perMonth > 0 ? Math.round((1 - billing.annual.perMonth / billing.monthly.perMonth) * 100) : 0;
  const proPrice = headlinePrice || monthly;
  const priceLabels = {
    monthly: `${monthly}/mo`,
    annual: `${annualPerMonth}/mo`,
    annualNote: `${annualCharged} billed once a year${savePct > 0 ? ` · save ${savePct}%` : ''}`,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07080a] text-slate-900 dark:text-slate-100 font-sans p-4 sm:p-8 relative overflow-hidden">

      <div className="max-w-4xl mx-auto z-10 relative space-y-8">
        <header className="flex flex-wrap items-center gap-4 border-b border-slate-200 dark:border-slate-900 pb-6">
          <Link
            href="/dashboard"
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-900 rounded-xl transition-all"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-400" /> Subscription & Billing
          </h1>
        </header>

        {justUpgraded && (
          <div className="flex items-start gap-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-5">
            <PartyPopper className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">Welcome to Pro! Your payment was successful.</p>
              <p className="text-emerald-700 dark:text-emerald-400/90 mt-1">
                Every Pro feature is unlocked now.{' '}
                <Link href="/dashboard/builder?ai=1" className="underline font-semibold">
                  Let AI write your CV →
                </Link>
              </p>
            </div>
          </div>
        )}
        {searchParams.checkout === 'success' && !ent.isPro && (
          <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800 dark:text-amber-300">
              <p className="font-bold">We are confirming your payment.</p>
              <p className="mt-1">This usually takes a few seconds. Refresh this page in a moment. If Pro is not active after a few minutes, contact support with your receipt.</p>
            </div>
          </div>
        )}

        {(payment === 'paid' || (payment === 'pending' && hasPass)) && hasPass && (
          <div className="flex items-start gap-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-5">
            <PartyPopper className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">Payment received. Welcome to Pro!</p>
              <p className="text-emerald-700 dark:text-emerald-400/90 mt-1">
                Pro is active until <strong>{passUntil}</strong>.{' '}
                <Link href="/dashboard/builder?ai=1" className="underline font-semibold">
                  Let AI write your CV →
                </Link>
              </p>
            </div>
          </div>
        )}
        {payment === 'pending' && !hasPass && (
          <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800 dark:text-amber-300">
              <p className="font-bold">Your payment is waiting for confirmation.</p>
              <p className="mt-1">Khalti or eSewa has not confirmed it yet. Refresh this page in a few minutes; Pro switches on automatically once it is confirmed.</p>
            </div>
          </div>
        )}
        {(payment === 'cancelled' || payment === 'failed' || payment === 'refunded') && (
          <div className="flex items-start gap-3 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <XCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
            <div className="text-sm text-slate-700 dark:text-slate-300">
              <p className="font-bold">
                {payment === 'cancelled' ? 'Payment cancelled.' : payment === 'refunded' ? 'This payment was refunded.' : 'We could not confirm that payment.'}
              </p>
              <p className="mt-1">
                {payment === 'cancelled'
                  ? 'You have not been charged. You can try again whenever you are ready.'
                  : payment === 'refunded'
                  ? 'The money has been returned, so Pro was not added for it.'
                  : 'If money left your account, contact support with the transaction ID from Khalti or eSewa and we will sort it out.'}
              </p>
            </div>
          </div>
        )}

        {/* Current plan */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:col-span-2 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Your plan</span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                  {isAdmin ? (
                    <>
                      Administrator <ShieldCheck className="w-5 h-5 text-indigo-400" />
                    </>
                  ) : isPaid ? (
                    <>
                      Pro <Crown className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                    </>
                  ) : (
                    <>Free</>
                  )}
                </h3>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full border bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20 text-indigo-500">
                Active
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAdmin
                ? 'Staff accounts have every feature unlocked. No payment needed.'
                : hasPass
                ? `Pro is active until ${passUntil}. You have the AI CV writer, job tailoring, all premium templates, Word/LaTeX export and unlimited scans.`
                : isPaid
                ? 'Thank you for supporting myCVpal. You have the AI CV writer, job tailoring, all premium templates, Word/LaTeX export and unlimited scans.'
                : 'You are on the Free plan: build and download a clean ATS CV with the Classic, Simple and Nova templates. Upgrade to let AI write and tailor your CV, unlock premium designs and Word export.'}
            </p>

            {!ent.isPro && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold">AI ATS scans used</span>
                  <span className="font-mono text-indigo-500 font-bold">
                    {scansUsed} / {scansLimit}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-[#161a22] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (scansUsed / Math.max(1, scansLimit)) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{scansRemaining} scans left</span>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                {isPaid ? 'Billing' : 'Pro costs'}
              </span>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1.5">
                {isAdmin ? 'Staff' : isPaid ? 'Pro' : proPrice}
                {!isAdmin && !isPaid && <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">/mo</span>}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                {isAdmin
                  ? 'Unrestricted access.'
                  : isSubscriber
                  ? 'Change card, download invoices, switch to yearly or cancel at any time.'
                  : hasPass
                  ? `Active until ${passUntil}. One-time payment, no auto-renewal.`
                  : showNpr
                  ? 'Pay once with Khalti or eSewa. No auto-renewal.'
                  : billing.annualAvailable
                  ? `Or ${annualPerMonth}/mo billed yearly. Cancel any time.`
                  : 'Cancel any time.'}
              </p>
            </div>
            {isSubscriber && <ManageSubscriptionButton />}
          </div>
        </div>

        {hasPass && local.enabled && (
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Extend Pro</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Still job hunting? Add more months now; they start after {passUntil}.</p>
            </div>
            <div className="max-w-xl">
              <LocalPay local={local} signedIn mode="extend" nextPath="/dashboard/settings/billing" />
            </div>
          </div>
        )}

        {/* Plans */}
        <div className="space-y-6 pt-2">
          <div className="text-center max-w-md mx-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Free vs Pro</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Pro does the writing for you and tailors your CV to every job you apply for.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="bg-white dark:bg-[#0f1115]/40 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">Free</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Write a clean, ATS-friendly CV yourself.</p>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {showNpr ? formatNpr(0) : formatMoney(0, billing.monthly.currency)}
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/mo</span>
                </div>
                <ul className="space-y-2.5 pt-2 text-xs text-slate-700 dark:text-slate-300">
                  {FREE_FEATURES.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                disabled
                className="w-full bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-default"
              >
                {ent.isPro ? 'Included' : 'Current plan'}
              </button>
            </div>

            <div className="bg-white dark:bg-[#0f1115] border border-indigo-200 dark:border-indigo-500/30 rounded-3xl p-8 space-y-6 flex flex-col justify-between shadow-xl shadow-indigo-600/5">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1">
                    Pro <Crown className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  </h4>
                  <span className="text-[9px] font-bold uppercase bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500 border border-indigo-200 dark:border-indigo-500/20 px-2 py-0.5 rounded">
                    Most popular
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">AI writes and tailors your CV for every job.</p>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {proPrice}
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/mo</span>
                </div>
                <ul className="space-y-2.5 pt-2 text-xs text-slate-700 dark:text-slate-300">
                  {PRO_FEATURES.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              </div>

              {ent.isPro ? (
                <button
                  disabled
                  className="w-full bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-default"
                >
                  {isAdmin ? 'Included with admin access' : 'Current plan'}
                </button>
              ) : (
                <div className="space-y-4">
                  {(billing.enabled || !local.enabled) && (
                    <BillingClientButton enabled={billing.enabled} annualAvailable={billing.annualAvailable} prices={priceLabels} />
                  )}
                  {billing.enabled && local.enabled && (
                    <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /> or pay in NPR <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    </div>
                  )}
                  {local.enabled && <LocalPay local={local} signedIn nextPath="/dashboard/settings/billing" />}
                </div>
              )}
            </div>
          </div>
        </div>

        {history.length > 0 && (
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-3xl mx-auto">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Your NPR payments</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-3 font-semibold">Date</th>
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 pr-3 font-semibold">Plan</th>
                    <th className="py-2 pr-3 font-semibold">Amount</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-300">
                  {history.map((h) => (
                    <tr key={h.id} className="border-b border-slate-100 dark:border-slate-900 last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">{formatDate(h.created_at)}</td>
                      <td className="py-2 pr-3">{h.provider === 'khalti' ? 'Khalti' : h.provider === 'esewa' ? 'eSewa' : 'myCVpal'}</td>
                      <td className="py-2 pr-3">{h.months} month{h.months === 1 ? '' : 's'}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{formatNpr(h.amount)}</td>
                      <td className="py-2">
                        {h.status === 'paid' ? `Paid · until ${h.expiresAt ? formatDate(h.expiresAt) : ''}` : h.status === 'pending' ? 'Waiting for confirmation' : 'Refunded'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FAQ */}
        <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 max-w-3xl mx-auto">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-400" /> Billing questions
          </h3>
          <div className="grid sm:grid-cols-2 gap-6 pt-2 text-xs">
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Can I cancel any time?</h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {billing.enabled ? 'Card subscriptions can be cancelled with “Manage subscription” on this page; you keep Pro until the end of the period you paid for. ' : ''}
                {local.enabled ? 'Khalti and eSewa payments are one-time, so there is nothing to cancel: Pro simply ends on the date shown.' : ''}
                {!billing.enabled && !local.enabled ? 'Yes. You keep Pro until the end of the period you paid for.' : ''}
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Is my payment secure?</h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Payments are handled by {[billing.enabled && 'Stripe', local.khalti && 'Khalti', local.esewa && 'eSewa'].filter(Boolean).join(', ') || 'our payment partners'}. myCVpal never sees your card number, wallet password or PIN.
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Which payment methods work?</h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {local.enabled
                  ? `In Nepal you can pay in rupees with ${[local.khalti && 'Khalti', local.esewa && 'eSewa'].filter(Boolean).join(' or ')}: a one-time payment for 1, 3 or 12 months, with no auto-renewal. `
                  : ''}
                {billing.enabled ? 'Cards (Visa, Mastercard, American Express) and wallets such as Apple Pay and Google Pay are billed monthly or yearly by Stripe.' : ''}
                {!local.enabled && !billing.enabled ? 'Online payments are being set up.' : ''}
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">What happens to my CVs if I cancel?</h4>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Nothing is deleted. You can still open and download them with the free templates; premium templates and AI tools unlock again when you resubscribe.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' });
}
