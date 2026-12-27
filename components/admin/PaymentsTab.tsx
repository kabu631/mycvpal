'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Gift, RefreshCw, Search, Undo2, Wallet } from 'lucide-react';
import { formatNpr } from '@/lib/money';

type StatusFilter = 'all' | 'paid' | 'pending' | 'failed' | 'refunded';

interface Row {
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

interface Summary {
  revenue30: number;
  revenueAll: number;
  byProvider30: Record<string, number>;
  paidCount30: number;
  activePasses: number;
  pending24h: number;
}

const PROVIDERS: Record<string, string> = { khalti: 'Khalti', esewa: 'eSewa', manual: 'Manual' };

const STATUS_STYLE: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  initiated: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  refunded: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  failed: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  expired: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  cancelled: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
};

function day(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' });
}

function time(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kathmandu',
  });
}

const card = 'bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl';
const input = 'w-full bg-white dark:bg-[#0a0b0f] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500';

export default function PaymentsTab({
  notify,
  onAudit,
}: {
  notify: (msg: string, type?: 'success' | 'error') => void;
  onAudit: (action: string, target: string, details: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [grant, setGrant] = useState({ email: '', months: '1', amount: '', note: '' });

  const load = useCallback(async (q: string, st: StatusFilter) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/payments?${new URLSearchParams({ q, status: st })}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.status === 503 && data.setup) {
        setSetupNeeded(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Could not load payments');
      setRows(data.rows);
      setSummary(data.summary);
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    const t = setTimeout(() => load(query, status), query ? 300 : 0);
    return () => clearTimeout(t);
  }, [query, status, load]);

  const act = async (body: Record<string, unknown>, key: string) => {
    setBusy(key);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      return data;
    } catch (e) {
      notify((e as Error).message, 'error');
      return null;
    } finally {
      setBusy(null);
    }
  };

  const recheck = async (row: Row) => {
    const data = await act({ action: 'recheck', id: row.id }, row.id);
    if (!data) return;
    notify(data.changed ? `Status is now “${data.status}”` : `No change: still “${data.status}”`);
    if (data.changed) onAudit('PAYMENT_RECHECK', row.email, `${row.id}: ${row.status} → ${data.status}`);
    load(query, status);
  };

  const refund = async (row: Row) => {
    const msg =
      `Mark this ${formatNpr(row.amount)} ${PROVIDERS[row.provider] || row.provider} payment from ${row.email} as refunded?\n\n` +
      'Their Pro time from it is removed straight away. This does not send money back: ' +
      `refund it in your ${PROVIDERS[row.provider] || 'gateway'} merchant dashboard as well.`;
    if (!window.confirm(msg)) return;
    const data = await act({ action: 'refund', id: row.id }, row.id);
    if (!data) return;
    notify(data.shiftedPasses ? `Refunded. ${data.shiftedPasses} later pass(es) moved earlier.` : 'Marked as refunded.');
    onAudit('PAYMENT_REFUND', row.email, `${row.id} (${formatNpr(row.amount)}, ${row.months} mo)`);
    load(query, status);
  };

  const submitGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await act(
      { action: 'grant', email: grant.email, months: Number(grant.months), amount: Number(grant.amount || 0), note: grant.note },
      'grant',
    );
    if (!data) return;
    notify(`${grant.email} has Pro until ${day(data.expiresAt)}`);
    onAudit('GRANT_PASS', grant.email, `${grant.months} mo, ${formatNpr(Number(grant.amount || 0))}${grant.note ? ` · ${grant.note}` : ''}`);
    setGrant({ email: '', months: '1', amount: '', note: '' });
    load(query, status);
  };

  if (setupNeeded) {
    return (
      <div className={`${card} p-6 space-y-2`}>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Payments table not created yet</h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Run <code className="font-mono">npx prisma db push</code> (or the SQL in{' '}
          <code className="font-mono">prisma/migrations-manual/2026-12-22_add_payments.sql</code>) to start taking Khalti and eSewa payments.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Last 30 days', value: summary ? formatNpr(summary.revenue30) : '…', sub: summary ? `${summary.paidCount30} payments` : '' },
          { label: 'All time', value: summary ? formatNpr(summary.revenueAll) : '…', sub: 'Paid NPR passes' },
          { label: 'Active passes', value: summary ? String(summary.activePasses) : '…', sub: 'Users with Pro from NPR' },
          { label: 'Unfinished (24h)', value: summary ? String(summary.pending24h) : '…', sub: 'Started, not confirmed yet' },
        ].map((c) => (
          <div key={c.label} className={`${card} p-5 space-y-1`}>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">{c.label}</span>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{c.value}</div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{c.sub}</span>
          </div>
        ))}
      </div>

      {summary && Object.keys(summary.byProvider30).length > 0 && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-2">
          Last 30 days by method:{' '}
          {Object.entries(summary.byProvider30).map(([p, amt], i) => (
            <span key={p}>{i > 0 && ' · '}{PROVIDERS[p] || p} {formatNpr(amt)}</span>
          ))}
        </p>
      )}

      <form onSubmit={submitGrant} className={`${card} p-5 space-y-3`}>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-indigo-500" /> Give Pro manually
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            For bank transfers, cash or goodwill. It is added after any Pro time the user already has.
          </p>
        </div>
        <div className="grid sm:grid-cols-[2fr_1fr_1fr_2fr_auto] gap-2 items-end">
          <label className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">User email</span>
            <input required type="email" value={grant.email} onChange={(e) => setGrant({ ...grant, email: e.target.value })} className={input} placeholder="user@example.com" />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Months</span>
            <input required type="number" min={1} max={24} value={grant.months} onChange={(e) => setGrant({ ...grant, months: e.target.value })} className={input} />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Received (Rs)</span>
            <input type="number" min={0} value={grant.amount} onChange={(e) => setGrant({ ...grant, amount: e.target.value })} className={input} placeholder="0" />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Note</span>
            <input maxLength={190} value={grant.note} onChange={(e) => setGrant({ ...grant, note: e.target.value })} className={input} placeholder="e.g. Bank transfer ref 12345" />
          </label>
          <button
            type="submit"
            disabled={busy === 'grant'}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-60"
          >
            {busy === 'grant' ? 'Adding…' : 'Give Pro'}
          </button>
        </div>
      </form>

      <div className={`${card} overflow-hidden`}>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by email, name, payment ID, Khalti pidx or transaction ID…"
              className={`${input} pl-9`}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className={`${input} sm:w-40`}>
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Unfinished</option>
            <option value="failed">Failed / cancelled</option>
            <option value="refunded">Refunded</option>
          </select>
          <button
            type="button"
            onClick={() => load(query, status)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Reload
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-mono text-[9px] text-left">
                <th className="p-3">Date</th>
                <th className="p-3">User</th>
                <th className="p-3">Method</th>
                <th className="p-3">Pass</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Pro period</th>
                <th className="p-3">Reference</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    {query || status !== 'all' ? 'No payments match.' : 'No Khalti or eSewa payments yet.'}
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 align-top" data-payment={r.id}>
                  <td className="p-3 whitespace-nowrap text-slate-600 dark:text-slate-400">{time(r.created_at)}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">{r.name || '—'}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate max-w-[180px]">{r.email}</div>
                  </td>
                  <td className="p-3 text-slate-700 dark:text-slate-300">{PROVIDERS[r.provider] || r.provider}</td>
                  <td className="p-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{r.months} mo</td>
                  <td className="p-3 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">{formatNpr(r.amount)}</td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold capitalize ${STATUS_STYLE[r.status] || STATUS_STYLE.initiated}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {r.status === 'paid' ? (
                      <span className="flex items-center gap-1">
                        {r.active && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                        {day(r.startsAt)} – {day(r.expiresAt)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="p-3 font-mono text-[10px] text-slate-500 max-w-[200px]">
                    <div className="truncate" title={r.id}>ID {r.id}</div>
                    {r.providerRef && <div className="truncate" title={r.providerRef}>{r.provider === 'manual' ? r.providerRef : `ref ${r.providerRef}`}</div>}
                    {r.transactionId && <div className="truncate" title={r.transactionId}>{r.provider === 'manual' ? r.transactionId : `txn ${r.transactionId}`}</div>}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      {r.provider !== 'manual' && r.status !== 'refunded' && (
                        <button
                          onClick={() => recheck(r)}
                          disabled={busy === r.id}
                          title={r.status === 'paid' ? 'Ask the gateway again (detects refunds)' : 'Ask the gateway whether this was paid'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-500 hover:bg-indigo-500/10 disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${busy === r.id ? 'animate-spin' : ''}`} />
                          <span className="sr-only">Re-check</span>
                        </button>
                      )}
                      {r.status === 'paid' && (
                        <button
                          onClick={() => refund(r)}
                          disabled={busy === r.id}
                          title="Mark refunded and remove the Pro time"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                          <span className="sr-only">Mark refunded</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
        <Wallet className="w-3.5 h-3.5 shrink-0 mt-px" />
        Card subscriptions are not listed here; manage those in your Stripe dashboard. Times are Nepal time.
      </p>
    </div>
  );
}
