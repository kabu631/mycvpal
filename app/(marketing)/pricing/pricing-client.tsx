'use client';

import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, Shield, Crown, Loader2, ArrowRight } from 'lucide-react';
import type { PublicBilling } from '@/lib/billing';
import type { PublicLocalPayments } from '@/lib/nepal-payments';
import { formatMoney } from '@/lib/money';
import LocalPay from '@/components/billing/LocalPay';
import { formatNpr } from '@/lib/money';

interface PricingClientProps {
  user: { id?: string; email?: string | null } | null;
  billing: PublicBilling;
  local: PublicLocalPayments;
  isPro: boolean;
  isAdmin: boolean;
  hasSubscription: boolean;
  passUntil: string | null;
}

type Period = 'monthly' | 'annual';

interface Plan {
  name: string;
  description: string;
  perMonth: number;
  charged: number;
  currency: string;
  features: string[];
  ctaText: string;
  onClick: () => void;
  paid: boolean;
  highlight: boolean;
  badge: string;
  icon: React.ReactNode;
  disabled?: boolean;
  /** Overrides the formatted price and the line under it. */
  priceText?: string;
  priceNote?: string;
}

export default function PricingClient({ user, billing, local, isPro, isAdmin, hasSubscription, passUntil }: PricingClientProps) {
  const [billingPeriod, setBillingPeriod] = useState<Period>('monthly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('checkout') === 'cancel') {
      setNotice('Checkout was cancelled and you have not been charged. You can upgrade whenever you are ready.');
    }
  }, []);

  const period: Period = billing.annualAvailable ? billingPeriod : 'monthly';
  const pro = period === 'annual' ? billing.annual : billing.monthly;
  const savePct =
    billing.monthly.perMonth > 0 ? Math.round((1 - billing.annual.perMonth / billing.monthly.perMonth) * 100) : 0;

  const hasPass = !!passUntil && !hasSubscription && !isAdmin;
  const passUntilText = passUntil
    ? new Date(passUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' })
    : '';
  // Without Stripe, the Pro card shows the NPR monthly pass price.
  const nprOnly = !billing.enabled && local.enabled;
  const npr1 = local.plans.find((p) => p.months === 1) || local.plans[0];
  const showNprSection = local.enabled && !isAdmin && !hasSubscription;
  const scrollToNpr = () => document.getElementById('pay-npr')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const proCta = (): { text: string; onClick: () => void; disabled: boolean } => {
    if (isAdmin) return { text: 'Included with admin access', onClick: () => {}, disabled: true };
    if (hasSubscription) return { text: 'Manage my subscription', onClick: startCheckout, disabled: false };
    if (hasPass) return local.enabled
      ? { text: 'Extend Pro', onClick: scrollToNpr, disabled: false }
      : { text: 'View my plan', onClick: startCheckout, disabled: false };
    if (billing.enabled) return { text: 'Upgrade to Pro', onClick: startCheckout, disabled: false };
    if (local.enabled) return { text: 'Pay with Khalti or eSewa', onClick: scrollToNpr, disabled: false };
    return { text: 'Payments opening soon', onClick: startCheckout, disabled: !!user };
  };
  const startCheckout = async () => {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'upgrade_clicked', { from_page: 'pricing_page', interval: period });
    }
    if (!user) {
      window.location.href = `/signup?next=${encodeURIComponent('/pricing')}`;
      return;
    }
    if (isPro) {
      window.location.href = '/dashboard/settings/billing';
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interval: period }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'Could not start the payment page. Please try again.');
      window.location.href = data.url;
    } catch (err: any) {
      setError(err.message || 'Could not start the payment page. Please try again.');
      setLoading(false);
    }
  };

  // Defined after startCheckout, which it refers to.
  const cta = proCta();

  const plans: Plan[] = [
    {
      name: 'Free',
      description: 'Everything you need to write a clean, ATS-friendly CV yourself.',
      perMonth: 0,
      charged: 0,
      currency: billing.monthly.currency,
      features: [
        'CV Builder with live preview',
        '3 ATS templates (Classic, Simple, Nova) + PDF download',
        '10 free Word (.docx) CV templates',
        'CV score & job-keyword match',
        '1 saved CV · 10 AI ATS scans',
        'Job application tracker',
      ],
      ctaText: user ? 'Open the CV Builder' : 'Start free',
      onClick: () => {
        window.location.href = user ? '/dashboard/builder' : '/signup?next=%2Fdashboard%2Fbuilder';
      },
      paid: false,
      highlight: false,
      badge: 'No card needed',
      ...(nprOnly ? { priceText: formatNpr(0) } : {}),
      icon: <Shield className="w-5 h-5 text-slate-400" />,
    },
    {
      name: 'Pro',
      description: 'AI writes and tailors your CV for every job, in premium designs.',
      perMonth: pro.perMonth,
      charged: pro.charged,
      currency: pro.currency,
      ...(nprOnly && npr1
        ? {
            priceText: formatNpr(Math.round(npr1.amount / npr1.months)),
            priceNote: 'Pay once with Khalti or eSewa, no auto-renewal',
          }
        : {}),
      features: [
        'AI CV writer: full CV from your old CV or notes',
        'AI rewrite of summary & bullet points',
        'One-click tailoring to each job advert',
        '8 premium templates incl. photo designs, no footer',
        'Word (.docx), LaTeX & Overleaf export',
        'Unlimited ATS scans & saved CV versions',
        'AI cover letters & interview prep',
      ],
      ctaText: cta.text,
      onClick: cta.onClick,
      paid: true,
      highlight: true,
      badge: isPro ? 'Your plan' : 'Most popular',
      icon: <Crown className="w-5 h-5 text-yellow-400 fill-yellow-400/20" />,
      disabled: cta.disabled,
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink-900 relative overflow-hidden py-16 px-6">
      
      <div className="max-w-6xl mx-auto z-10 relative">
        {/* Title and Intro */}
        <div className="text-center max-w-2xl mx-auto space-y-4 mb-12 animate-fadeIn">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em] text-ink-950 leading-tight">Simple plans, in dollars or rupees</h1>
          <p className="text-slate-500 text-sm sm:text-base leading-relaxed">
            Build a clean ATS CV for free. Go Pro when you want AI to write it for you and tailor it to every job you apply for.
          </p>
        </div>

        {/* Annual Toggle Switch */}
        {billing.annualAvailable && (
        <div className="flex items-center justify-center gap-4 mb-16 animate-fadeIn">
          <span className={`text-xs font-semibold ${billingPeriod === 'monthly' ? 'text-slate-900' : 'text-slate-400'} transition-colors`}>
            Billed Monthly
          </span>
          <button
            onClick={() => setBillingPeriod(prev => prev === 'monthly' ? 'annual' : 'monthly')}
            className="w-12 h-6 rounded-full bg-slate-200 border border-slate-300 p-1 flex items-center relative transition-colors duration-300 focus:outline-none"
            aria-label="Toggle billing frequency"
          >
            <div
              className={`w-4 h-4 rounded-full bg-indigo-500 shadow-md transform transition-transform duration-300 ${
                billingPeriod === 'annual' ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-semibold ${billingPeriod === 'annual' ? 'text-slate-900' : 'text-slate-400'} transition-colors`}>
              Billed Annually
            </span>
            {savePct > 0 && (
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Save {savePct}%
              </span>
            )}
          </div>
        </div>
        )}
        {!billing.annualAvailable && <div className="mb-12" />}

        {notice && (
          <div className="max-w-md mx-auto mb-8 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-xs">
            {notice}
          </div>
        )}

        {error && (
          <div className="max-w-md mx-auto mb-8 bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-rose-600 text-xs animate-fadeIn">
            <span className="font-semibold flex-1">{error}</span>
          </div>
        )}

        {/* Plan Cards Grid */}
        <div className="grid md:grid-cols-2 gap-8 mb-24 items-stretch max-w-4xl mx-auto">
          {plans.map((plan, idx) => {
            const isFree = !plan.paid;
            const isLoading = plan.paid && loading;

            return (
              <div
                key={idx}
                className={`rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 hover:translate-y-[-4px] relative overflow-hidden ${
                  plan.highlight
                    ? 'bg-ink-950 border border-ink-950 shadow-page'
                    : 'bg-white border border-slate-200 hover:border-indigo-200 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="space-y-6">
                  {/* Top Bar with Badge */}
                  <div className="flex justify-between items-center">
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${
                      plan.highlight ? 'text-indigo-200' : 'text-slate-400'
                    }`}>
                      {plan.badge}
                    </span>
                    {plan.icon}
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className={`text-xl font-bold flex items-center gap-1.5 ${plan.highlight ? 'text-white' : 'text-slate-900'}`}>
                      {plan.name}
                    </h3>
                    <p className={`text-xs mt-2 leading-relaxed ${plan.highlight ? 'text-indigo-100' : 'text-slate-500'}`}>
                      {plan.description}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="pt-2">
                    {isFree ? (
                      <div className={`text-3xl font-black ${plan.highlight ? 'text-white' : 'text-slate-900'}`}>{plan.priceText || formatMoney(0, plan.currency)}</div>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className={`text-3xl font-black ${plan.highlight ? 'text-white' : 'text-slate-900'}`}>
                          {plan.priceText || formatMoney(plan.perMonth, plan.currency)}
                        </span>
                        <span className={`text-xs font-semibold ${plan.highlight ? 'text-indigo-200' : 'text-slate-400'}`}>
                          /month
                        </span>
                      </div>
                    )}
                    <span className={`text-[10px] block mt-1 ${plan.highlight ? 'text-indigo-200' : 'text-slate-400'}`}>
                      {isFree
                        ? 'Free forever'
                        : plan.priceNote
                          ? plan.priceNote
                          : period === 'annual'
                          ? `${formatMoney(plan.charged, plan.currency)} billed once a year, cancel anytime`
                          : 'Billed monthly, cancel anytime'}
                    </span>
                  </div>

                  {/* Feature Checklist */}
                  <div className={`border-t pt-6 space-y-3.5 ${plan.highlight ? 'border-white/20' : 'border-slate-100'}`}>
                    <span className={`text-[10px] uppercase tracking-widest font-bold block ${plan.highlight ? 'text-indigo-200' : 'text-slate-400'}`}>Included Features</span>
                    <ul className="space-y-3 text-xs">
                      {plan.features.map((feature, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2.5 leading-tight">
                          <Check className={`w-4 h-4 shrink-0 mt-0.5 ${plan.highlight ? 'text-white' : 'text-emerald-500'}`} />
                          <span className={plan.highlight ? 'text-indigo-100' : 'text-slate-600'}>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Call To Action */}
                <div className="pt-8">
                  {plan.paid ? (
                    <button
                      onClick={plan.onClick}
                      disabled={loading || plan.disabled}
                      className={`w-full py-3.5 px-6 rounded-xl text-xs font-bold transition-all duration-300 shadow-md flex items-center justify-center gap-2 group active:scale-[0.98] disabled:opacity-70 disabled:cursor-default ${
                        plan.highlight
                          ? 'bg-white text-indigo-700 hover:bg-indigo-50 shadow-white/20'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/10'
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Opening secure checkout…</span>
                        </>
                      ) : (
                        <>
                          <span>{plan.ctaText}</span>
                          {!plan.disabled && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={plan.onClick}
                      disabled={loading}
                      className="w-full py-3.5 px-6 rounded-xl text-xs font-bold transition-all duration-300 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 group"
                    >
                      <span>{plan.ctaText}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {showNprSection && (
          <section id="pay-npr" className="max-w-2xl mx-auto -mt-12 mb-24 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5 scroll-mt-24">
            <div className="text-center space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Nepal 🇳🇵</span>
              <h2 className="text-xl font-bold text-slate-900">
                {hasPass ? 'Extend your Pro' : nprOnly ? 'Get Pro in Nepali rupees' : 'Paying from Nepal? Pay in rupees'}
              </h2>
              <p className="text-xs text-slate-500">
                {hasPass
                  ? `Your Pro is active until ${passUntilText}. Extra months are added after that date.`
                  : `Pay once with ${[local.khalti && 'Khalti', local.esewa && 'eSewa'].filter(Boolean).join(' or ')}. No card and no auto-renewal: choose how long you need Pro.`}
              </p>
            </div>
            <LocalPay local={local} signedIn={!!user} nextPath="/pricing" mode={hasPass ? 'extend' : 'buy'} tone="light" />
          </section>
        )}

        {/* FAQs */}
        <section className="bg-slate-50 border border-slate-200 rounded-3xl p-8 md:p-12 space-y-8 max-w-4xl mx-auto">
          <div className="text-center max-w-lg mx-auto space-y-2">
            <HelpCircle className="w-6 h-6 text-indigo-600 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <p className="text-slate-500 text-xs">Got questions about billing, security, or capabilities? We have answers.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 text-xs leading-relaxed">
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800">Can I cancel my subscription anytime?</h4>
              <p className="text-slate-500">Yes. Subscriptions can be cancelled from Settings → Billing → “Manage subscription”, and you keep Pro until the end of the period you paid for. Khalti and eSewa payments are one-time, so there is nothing to cancel.</p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800">Is my payment information safe?</h4>
              <p className="text-slate-500">
                Yes. Payments are handled by {[billing.enabled && 'Stripe (PCI-DSS certified)', local.khalti && 'Khalti', local.esewa && 'eSewa'].filter(Boolean).join(', ') || 'our payment partners'}. myCVpal never sees or stores your card number, wallet password or PIN.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800">What payment methods do you accept?</h4>
              <p className="text-slate-500">
                {local.enabled && `In Nepal: ${[local.khalti && 'Khalti', local.esewa && 'eSewa'].filter(Boolean).join(' and ')}, paid once in rupees for the months you choose. `}
                {billing.enabled
                  ? 'Worldwide: Visa, Mastercard, American Express and wallets such as Apple Pay and Google Pay, billed monthly or yearly through Stripe.'
                  : !local.enabled
                  ? 'Online payments are being set up.'
                  : ''}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800">Do I have to pay to make a CV?</h4>
              <p className="text-slate-500">No. The Free plan lets you build, score and download a professional ATS CV, and you can grab any of our free Word templates. Pro is for when you want AI to write and tailor it for you.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
