'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Loader2, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

export const inputCls =
  'w-full bg-white dark:bg-[#0b0d12] border border-slate-200 dark:border-slate-800 focus:border-indigo-500 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 outline-none transition';
export const labelCls = 'block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1';

export function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
  hint,
  autoComplete,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
  hint?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete ?? 'off'}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
      {hint && <span className="block mt-1 text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

/** Textarea that grows with its content. */
export function AutoTextArea({
  value,
  onChange,
  placeholder,
  minRows = 3,
  className = '',
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minRows?: number;
  className?: string;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight + 2, minRows * 22 + 18)}px`;
  }, [value, minRows]);
  return (
    <textarea
      ref={ref}
      value={value}
      rows={minRows}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputCls} resize-none leading-relaxed ${className}`}
    />
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  minRows,
  hint,
  action,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minRows?: number;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-end justify-between gap-2">
        <span className={labelCls}>{label}</span>
        {action}
      </div>
      <AutoTextArea value={value} onChange={onChange} placeholder={placeholder} minRows={minRows} ariaLabel={label} />
      {hint && <div className="mt-1 text-[11px] text-slate-400">{hint}</div>}
    </div>
  );
}

/** One bullet per line. Keeps empty lines while typing so Enter works naturally. */
export function BulletsField({
  label = 'Key achievements (one per line)',
  bullets,
  onChange,
  placeholder,
  action,
  hint,
}: {
  label?: string;
  bullets: string[];
  onChange: (b: string[]) => void;
  placeholder?: string;
  action?: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <TextAreaField
      label={label}
      value={bullets.join('\n')}
      onChange={(v) => onChange(v.split('\n').map((l) => l.replace(/^\s*(?:[•●▪◦\-*]|\d+[.)])\s+/, '')))}
      placeholder={placeholder}
      minRows={3}
      action={action}
      hint={hint}
    />
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'ai' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/20 border border-indigo-600',
  secondary:
    'bg-white dark:bg-[#0f1115] hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800',
  ghost: 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent',
  ai: 'bg-brand-600 hover:bg-brand-700 text-white border border-violet-600 shadow-sm shadow-violet-600/20',
  danger: 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-transparent',
};

export function Btn({
  children,
  onClick,
  variant = 'secondary',
  size = 'md',
  disabled,
  loading,
  className = '',
  title,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: Variant;
  size?: 'sm' | 'md';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  title?: string;
  type?: 'button' | 'submit';
}) {
  const sz = size === 'sm' ? 'text-xs px-2.5 py-1.5 gap-1.5' : 'text-sm px-3.5 py-2 gap-2';
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${sz} ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function ProBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 ${className}`}>
      Pro
    </span>
  );
}

/** Card for one repeated item (a job, a degree…). */
export function ItemCard({
  title,
  subtitle,
  open,
  onToggle,
  onRemove,
  onUp,
  onDown,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  onRemove?: () => void;
  onUp?: () => void;
  onDown?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0b0d12]/60">
      <div className="flex items-center gap-1 px-3 py-2">
        <button type="button" onClick={onToggle} className="flex-1 min-w-0 text-left">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{title}</div>
          {subtitle && <div className="text-[11px] text-slate-500 truncate">{subtitle}</div>}
        </button>
        {onUp && (
          <button type="button" onClick={onUp} title="Move up" className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        )}
        {onDown && (
          <button type="button" onClick={onDown} title="Move down" className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        )}
        {onRemove && (
          <button type="button" onClick={onRemove} title="Delete" className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button type="button" onClick={onToggle} className="p-1.5 rounded-md text-slate-400 hover:text-slate-700" aria-label={open ? 'Collapse' : 'Expand'}>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>
      {open && <div className="px-3 pb-3 pt-1 space-y-3 border-t border-slate-200/70 dark:border-slate-800/70">{children}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600 dark:text-slate-300">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
      {label}
    </label>
  );
}

export function Notice({ tone = 'info', children, onClose }: { tone?: 'info' | 'error' | 'success' | 'warn'; children: React.ReactNode; onClose?: () => void }) {
  const tones = {
    info: 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-500/10 dark:border-indigo-500/20 dark:text-indigo-300',
    error: 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-300',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-300',
    warn: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-300',
  };
  return (
    <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${tones[tone]}`}>
      <div className="flex-1">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100 font-bold" aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0f1115]/95 backdrop-blur">
          <div className="font-bold text-slate-800 dark:text-white text-sm">{title}</div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none" aria-label="Close">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
