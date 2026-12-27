'use client';

import React, { useState } from 'react';
import { Loader2, AlertCircle, Check } from 'lucide-react';
import type { PublicLocalPayments, LocalProvider } from '@/lib/nepal-payments';
import { formatNpr } from '@/lib/money';

interface LocalPayProps {
  local: PublicLocalPayments;
  signedIn: boolean;
  /** Where to come back to after signing up. */
  nextPath?: string;
  /** "extend" changes the wording for people who already have a pass. */
  mode?: 'buy' | 'extend';
  tone?: 'light' | 'auto';
}


const PROVIDER_STYLE: Record<LocalProvider, { label: string; className: string }> = {
  khalti: { label: 'Pay with Khalti', className: 'bg-[#5C2D91] hover:bg-[#4b2377] text-white' },
  esewa: { label: 'Pay with eSewa', className: 'bg-[#60BB46] hover:bg-[#4fa236] text-white' },
};

/** Duration picker + Khalti / eSewa buttons for a one-off Pro pass in NPR. */
export default function LocalPay({ local, signedIn, nextPath = '/pricing', mode = 'buy', tone = 'auto' }: LocalPayProps) {
  const [months, setMonths] = useState<number>(local.plans[0]?.months || 1);
  const [busy, setBusy] = useState<LocalProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!local.enabled) return null;
  const monthly = local.plans.find((p) => p.months === 1)?.amount || local.plans[0].amount / local.plans[0].months;
  const providers = (['khalti', 'esewa'] as LocalProvider[]).filter((p) => local[p]);
  const dark = tone === 'auto';

  const pay = async (provider: LocalProvider) => {
    if (!signedIn) {
      window.location.href = `/signup?next=${encodeURIComponent(nextPath)}`;
      return;
    }
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'upgrade_clicked', { from_page: nextPath, provider, months: String(months) });
    }
    setBusy(provider);
    setError(null);
    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, months }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not start the payment. Please try again.');
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.action && data.fields) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.action;
        Object.entries(data.fields as Record<string, string>).forEach(([name, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = name;
          input.value = value;
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
        return;
      }
      throw new Error('Could not start the payment. Please try again.');
    } catch (err: any) {
      setError(err.message || 'Could not start the payment. Please try again.');
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${local.plans.length >= 3 ? 'grid-cols-3' : local.plans.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {local.plans.map((p) => {
          const full = monthly * p.months;
          const save = p.months > 1 && full > p.amount ? Math.round((1 - p.amount / full) * 100) : 0;
          const active = p.months === months;
          return (
            <button
              key={p.months}
              type="button"
              onClick={() => setMonths(p.months)}
              aria-pressed={active}
              className={`relative rounded-xl border px-2 py-2.5 text-center transition-colors ${
                active
                  ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/30' + (dark ? ' dark:bg-indigo-500/10' : '')
                  : 'border-slate-200 bg-white hover:border-indigo-300' + (dark ? ' dark:border-slate-700 dark:bg-slate-900/60' : '')
              }`}
            >
              {active && <Check className="absolute top-1.5 right-1.5 w-3 h-3 text-indigo-600" />}
              <span className={`block text-[11px] font-semibold text-slate-500 ${dark ? 'dark:text-slate-400' : ''}`}>
                {p.months} month{p.months === 1 ? '' : 's'}
              </span>
              <span className={`block text-sm font-black text-slate-900 ${dark ? 'dark:text-white' : ''}`}>{formatNpr(p.amount)}</span>
              <span className={`block text-[10px] font-bold ${save ? 'text-emerald-600' : 'text-transparent'}`}>{save ? `Save ${save}%` : '·'}</span>
            </button>
          );
        })}
      </div>

      <div className={`grid gap-2 ${providers.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {providers.map((provider) => (
          <button
            key={provider}
            type="button"
            onClick={() => pay(provider)}
            disabled={busy !== null}
            className={`w-full rounded-xl py-3 text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-70 ${PROVIDER_STYLE[provider].className}`}
          >
            {busy === provider ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {busy === provider ? 'Opening…' : PROVIDER_STYLE[provider].label}
          </button>
        ))}
      </div>

      <p className={`text-[10px] text-slate-500 text-center leading-relaxed ${dark ? 'dark:text-slate-400' : ''}`}>
        One-time payment in Nepali rupees, no auto-renewal.{' '}
        {mode === 'extend' ? 'Extra months are added after your current Pro period.' : `Pro is active for ${months} month${months === 1 ? '' : 's'} from today.`}
      </p>

      {error && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
