'use client';

import React from 'react';
import Image from 'next/image';
import { Eye, EyeOff, ArrowUp, ArrowDown, Lock, Check, Plus } from 'lucide-react';
import { CV_TEMPLATES, ACCENT_SWATCHES, getTemplate, resolveAccent } from '@/lib/cv/templates';
import { ResumeData, SectionKey, BuiltInSectionKey, allSectionKeys, sectionTitle, emptyCustomSection, DEFAULT_SECTION_TITLES } from '@/lib/cv/schema';
import type { Edit } from './sections';
import { ProBadge, inputCls } from './ui';

const SIZES = [
  { label: 'Small', value: 0.93 },
  { label: 'Normal', value: 1 },
  { label: 'Large', value: 1.07 },
];

export default function DesignPanel({ data, edit, isPro }: { data: ResumeData; edit: Edit; isPro: boolean }) {
  const s = data.settings;
  const t = getTemplate(s.template);
  const accent = resolveAccent(t.id, s.accent);
  const keys = allSectionKeys(data);
  const hidden = new Set(s.hiddenSections);

  const moveKey = (k: SectionKey, dir: -1 | 1) =>
    edit((d) => {
      const order = allSectionKeys(d);
      const i = order.indexOf(k);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j], order[i]];
      d.settings.sectionOrder = order;
    });

  return (
    <div className="space-y-7">
      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Template</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {CV_TEMPLATES.map((tpl) => {
            const active = tpl.id === t.id;
            const locked = tpl.tier === 'pro' && !isPro;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => edit((d) => void ((d.settings.template = tpl.id), (d.settings.accent = '')))}
                className={`group text-left rounded-xl border-2 overflow-hidden transition bg-white dark:bg-[#0b0d12] ${
                  active ? 'border-indigo-500 ring-4 ring-indigo-500/15' : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                }`}
              >
                <div className="relative aspect-[1/1.2] overflow-hidden bg-slate-100">
                  <Image src={`/cv-templates/${tpl.id}.jpg`} alt={`${tpl.name} CV template`} fill sizes="200px" className="object-cover object-top" />
                  {active && (
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-indigo-600 text-white p-1">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  {locked && (
                    <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-slate-900/80 text-amber-300 px-2 py-0.5 text-[9px] font-bold uppercase">
                      <Lock className="w-2.5 h-2.5" /> Pro
                    </span>
                  )}
                </div>
                <div className="px-2.5 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                    {tpl.name}
                    {tpl.tier === 'free' && <span className="text-[9px] font-bold uppercase text-emerald-600">Free</span>}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-snug line-clamp-2">{tpl.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
          <strong className="text-slate-700 dark:text-slate-300">{t.name}:</strong> {t.description} <span className="text-slate-400">Best for: {t.bestFor}.</span>
        </p>
        {t.tier === 'pro' && !isPro && (
          <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
            You can try this design in the preview. Downloading it needs <ProBadge />.
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Accent colour</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => edit((d) => void (d.settings.accent = ''))}
            className={`h-8 px-3 rounded-full border text-[11px] font-semibold ${!s.accent ? 'border-indigo-500 text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}
          >
            Template default
          </button>
          {ACCENT_SWATCHES.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              aria-label={c.name}
              onClick={() => edit((d) => void (d.settings.accent = c.value))}
              className={`w-8 h-8 rounded-full ring-offset-2 ring-offset-white dark:ring-offset-[#0f1115] transition ${accent.toLowerCase() === c.value.toLowerCase() && s.accent ? 'ring-2 ring-indigo-500' : 'hover:scale-110'}`}
              style={{ background: c.value }}
            />
          ))}
          <label className="relative w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer" title="Custom colour">
            <input type="color" value={accent} onChange={(e) => edit((d) => void (d.settings.accent = e.target.value))} className="absolute inset-0 w-12 h-12 -translate-x-2 -translate-y-2 cursor-pointer" />
          </label>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">Dark, muted colours print well and look professional. Colour never affects ATS parsing.</p>
      </section>

      <section className="grid sm:grid-cols-2 gap-5">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Text size</h3>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5">
            {SIZES.map((z) => (
              <button
                key={z.label}
                type="button"
                onClick={() => edit((d) => void (d.settings.fontScale = z.value))}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${Math.abs(s.fontScale - z.value) < 0.01 ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Paper size</h3>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5">
            {(['A4', 'LETTER'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => edit((d) => void (d.settings.paper = p))}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${s.paper === p ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
              >
                {p === 'A4' ? 'A4 (Nepal, UK, Gulf…)' : 'US Letter'}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Sections</h3>
        <p className="text-[11px] text-slate-400 mb-3">Reorder, rename or hide sections. Standard headings (e.g. &quot;Work Experience&quot;) are easiest for ATS to recognise.</p>
        <div className="space-y-1.5">
          {keys.map((k, i) => {
            const isCustom = k.startsWith('custom:');
            const isHidden = hidden.has(k);
            return (
              <div key={k} className={`flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 px-2 py-1.5 ${isHidden ? 'opacity-55' : ''}`}>
                <button
                  type="button"
                  title={isHidden ? 'Show in CV' : 'Hide from CV'}
                  onClick={() =>
                    edit((d) => {
                      const h = new Set(d.settings.hiddenSections);
                      if (h.has(k)) h.delete(k);
                      else h.add(k);
                      d.settings.hiddenSections = Array.from(h);
                    })
                  }
                  className="p-1 rounded text-slate-400 hover:text-indigo-600"
                >
                  {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <input
                  className={`${inputCls} !py-1 !px-2 !text-xs`}
                  value={sectionTitle(data, k)}
                  onChange={(e) =>
                    edit((d) => {
                      if (isCustom) {
                        const cs = d.customSections.find((c) => `custom:${c.id}` === k);
                        if (cs) cs.title = e.target.value;
                      } else {
                        d.settings.sectionTitles[k as BuiltInSectionKey] = e.target.value;
                      }
                    })
                  }
                  onBlur={(e) => {
                    if (!isCustom && !e.target.value.trim())
                      edit((d) => void delete d.settings.sectionTitles[k as BuiltInSectionKey]);
                  }}
                  placeholder={isCustom ? 'Section title' : DEFAULT_SECTION_TITLES[k as BuiltInSectionKey]}
                />
                <button type="button" disabled={i === 0} onClick={() => moveKey(k, -1)} className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30" title="Move up">
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" disabled={i === keys.length - 1} onClick={() => moveKey(k, 1)} className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30" title="Move down">
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() =>
            edit((d) => {
              const cs = emptyCustomSection();
              d.customSections.push(cs);
              const order = allSectionKeys(d);
              d.settings.sectionOrder = order;
            })
          }
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
        >
          <Plus className="w-3.5 h-3.5" /> Add custom section (Volunteering, Publications, Training…)
        </button>
      </section>
    </div>
  );
}
