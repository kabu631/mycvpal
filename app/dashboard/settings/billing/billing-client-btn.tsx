'use client';

import React, { useState } from 'react';
import { Loader2, Zap, AlertCircle, Settings2 } from 'lucide-react';

type Interval = 'monthly' | 'annual';

interface PriceLabel {
  monthly: string;
  annual: string;
  annualNote: string;
}

interface BillingClientButtonProps {
  enabled: boolean;
  annualAvailable: boolean;
  prices: PriceLabel;
}

function track(event: string, params: Record<string, string>) {
  if (typeof window !== 'undefined' && (window as any).gtag) (window as any).gtag('event', event, params);
}

/** Monthly / yearly switch plus the "Upgrade to Pro" button. */
export default function BillingClientButton({ enabled, annualAvailable, prices }: BillingClientButtonProps) {
  const [interval, setBillingInterval] = useState<Interval>('monthly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      setError(null);
      track('upgrade_clicked', { from_page: 'billing_settings', interval });
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interval }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'Could not start the payment page. Please try again.');
      window.location.href = data.url;
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  if (!enabled) {
    return (
      <div className="w-full text-center text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4">
        Online payments are being set up. Please check back soon.
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      {annualAvailable && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-[11px] font-bold">
          {(['monthly', 'annual'] as Interval[]).map((iv) => (
            <button
              key={iv}
              type="button"
              onClick={() => setBillingInterval(iv)}
              className={`py-2 rounded-lg transition-colors ${
                interval === iv
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {iv === 'monthly' ? `Monthly · ${prices.monthly}` : `Yearly · ${prices.annual}`}
            </button>
          ))}
        </div>
      )}
      {annualAvailable && interval === 'annual' && (
        <p className="text-[10px] text-center text-emerald-600 dark:text-emerald-400 font-semibold">{prices.annualNote}</p>
      )}

      <button
        onClick={handleCheckout}
        disabled={loading}
        className="w-full relative group overflow-hidden bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 px-6 rounded-xl text-xs transition-all duration-300 shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/30 active:scale-[0.98] disabled:opacity-75 disabled:pointer-events-none flex items-center justify-center gap-2"
      >
        <span className="absolute inset-0 w-full h-full bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Opening secure checkout…</span>
          </>
        ) : (
          <>
            <Zap className="w-4 h-4 text-yellow-300 fill-yellow-300" />
            <span>Upgrade to Pro</span>
          </>
        )}
      </button>

      {error && <ErrorLine message={error} />}
    </div>
  );
}

/** Opens the Stripe Customer Portal (card, invoices, cancel). */
export function ManageSubscriptionButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || 'Could not open the billing portal.');
      window.location.href = data.url;
    } catch (err: any) {
      setError(err.message || 'Could not open the billing portal.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-2">
      <button
        onClick={open}
        disabled={loading}
        className="w-full bg-white dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-100 text-xs font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Settings2 className="w-4 h-4" />}
        <span>{loading ? 'Opening…' : 'Manage subscription'}</span>
      </button>
      {error && <ErrorLine message={error} />}
    </div>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/20 px-3 py-2 rounded-lg">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
