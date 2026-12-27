'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download, Crown, CheckCircle, Sparkles, PenLine, X, ShieldCheck, FileText } from 'lucide-react';
import type { LibraryItem } from '@/lib/cv/library';

export interface DesignCard {
  id: string;
  name: string;
  tier: 'free' | 'pro';
  tagline: string;
  description: string;
  bestFor: string;
}

function builderHref(item: LibraryItem) {
  return item.sample === 'blank' ? `/dashboard/builder?template=${item.template}` : `/dashboard/builder?sample=${item.sample}&template=${item.template}`;
}

function Lightbox({ src, alt, onClose }: { src: string | null; alt: string; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);
  if (!src) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <button type="button" onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white" aria-label="Close preview">
        <X className="w-7 h-7" />
      </button>
      <div className="relative w-full max-w-2xl aspect-[1/1.414] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Image src={src} alt={alt} fill sizes="(max-width: 768px) 100vw, 672px" className="object-contain" />
      </div>
    </div>
  );
}

export default function ResumeTemplatesClient({ library, designs }: { library: LibraryItem[]; designs: DesignCard[] }) {
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null);
  const [filter, setFilter] = useState('All');
  const tags = ['All', 'Blank', 'Entry level', 'Experienced', 'Working abroad'];
  const visible = filter === 'All' ? library : library.filter((l) => l.tags.includes(filter));

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-14 pb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" /> 100% free · No sign-up · ATS-friendly
        </span>
        <h1 className="mt-5 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">Free CV templates in Word (.docx)</h1>
        <p className="mt-4 text-base sm:text-lg text-slate-500 max-w-2xl mx-auto">
          Professionally written example CVs and blank templates that recruiters and Applicant Tracking Systems can read. Download, open in Word or Google Docs, and replace the text with yours.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <a href="#free-library" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 text-sm font-semibold">
            <Download className="w-4 h-4" /> Browse free templates
          </a>
          <Link href="/dashboard/builder?ai=1" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white px-5 py-3 text-sm font-semibold">
            <Sparkles className="w-4 h-4" /> Let AI write my CV
          </Link>
        </div>
      </section>

      {/* Free library */}
      <section id="free-library" className="max-w-7xl mx-auto px-6 pb-16 scroll-mt-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Free Word CV library</h2>
            <p className="text-sm text-slate-500 mt-1">Single-column, standard headings, real text (no tables, text boxes or images). Exactly what ATS software expects.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${filter === t ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 text-slate-600 hover:border-indigo-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visible.map((item) => (
            <article key={item.id} className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-lg transition">
              <button type="button" onClick={() => setPreview({ src: `/templates/free/${item.id}.jpg`, alt: item.title })} className="relative block aspect-[1/1.15] overflow-hidden bg-slate-100 border-b border-slate-100" aria-label={`Preview ${item.title}`}>
                <Image src={`/templates/free/${item.id}.jpg`} alt={`${item.title} preview`} fill sizes="(max-width: 640px) 100vw, 300px" className="object-cover object-top transition duration-300 group-hover:scale-[1.02]" />
                <span className="absolute top-3 left-3 rounded-full bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 shadow">FREE</span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/60 to-transparent text-white text-xs font-semibold py-2 opacity-0 group-hover:opacity-100 transition">Click to enlarge</span>
              </button>
              <div className="flex flex-col flex-1 p-4 gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{item.description}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {item.tags.map((t) => (
                    <span key={t} className="rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold px-2 py-0.5">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-auto grid grid-cols-2 gap-2">
                  <a href={`/templates/free/${item.id}.docx`} download={`${item.id}-mycvfriend.docx`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5">
                    <Download className="w-3.5 h-3.5" /> Word .docx
                  </a>
                  <Link href={builderHref(item)} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 text-slate-700 text-xs font-semibold py-2.5">
                    <PenLine className="w-3.5 h-3.5" /> Edit online
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Designer templates */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900">Designer templates in the CV Builder</h2>
            <p className="text-sm text-slate-500 mt-1">
              Fill in a form (or let AI do it) and get a perfectly formatted PDF with live preview. Two designs are free forever. Pro unlocks the premium designs, Word and LaTeX export, and the AI writer.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-5">
            {designs.map((d) => (
              <div key={d.id} className="flex flex-col rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                <button type="button" onClick={() => setPreview({ src: `/cv-templates/${d.id}.jpg`, alt: `${d.name} template` })} className="relative block aspect-[1/1.2] bg-slate-100 overflow-hidden" aria-label={`Preview the ${d.name} template`}>
                  <Image src={`/cv-templates/${d.id}.jpg`} alt={`${d.name} CV template`} fill sizes="(max-width: 768px) 50vw, 280px" className="object-cover object-top" />
                  {d.tier === 'pro' ? (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 shadow">
                      <Crown className="w-3 h-3" /> PRO
                    </span>
                  ) : (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 shadow">FREE</span>
                  )}
                </button>
                <div className="p-3.5 flex flex-col flex-1 gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{d.name}</h3>
                    <p className="text-[11px] text-slate-500 leading-snug">{d.tagline}</p>
                  </div>
                  <p className="text-[11px] text-slate-400">{d.bestFor}</p>
                  <Link
                    href={`/dashboard/builder?template=${d.id}`}
                    className={`mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold py-2 ${d.tier === 'pro' ? 'border border-amber-300 text-amber-700 hover:bg-amber-50' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                  >
                    {d.tier === 'pro' ? (
                      <>
                        <Crown className="w-3.5 h-3.5" /> Try in builder
                      </>
                    ) : (
                      <>
                        <PenLine className="w-3.5 h-3.5" /> Use for free
                      </>
                    )}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Free vs Pro */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900 text-center">Free gets you a solid CV. Pro gets you the interview.</h2>
        <div className="mt-8 grid md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <FileText className="w-5 h-5 text-slate-500" /> Free
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {['All Word templates on this page', 'CV Builder with live preview', 'Classic & Simple ATS designs', 'PDF and plain-text download', 'CV score & job-keyword match', '1 CV saved to your account'].map((f) => (
                <li key={f} className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border-2 border-indigo-500 p-6 bg-indigo-50/40 relative">
            <span className="absolute -top-3 left-6 rounded-full bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-1">MOST POPULAR</span>
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Crown className="w-5 h-5 text-amber-500" /> Pro
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {[
                'AI writes your whole CV from an old CV or notes',
                'AI rewrites your summary and bullet points',
                'One-click tailoring to every job advert',
                '8 premium designs (Horizon, Aurora, Executive…)',
                'Word (.docx), LaTeX & Overleaf export',
                'No footer, unlimited CV versions',
              ].map((f) => (
                <li key={f} className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" /> {f}
                </li>
              ))}
            </ul>
            <Link href="/pricing" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-sm font-semibold">
              <Crown className="w-4 h-4" /> See Pro pricing
            </Link>
          </div>
        </div>
        <div className="mt-10 rounded-2xl bg-slate-900 text-slate-300 p-6 text-sm leading-relaxed">
          <h3 className="text-white font-bold mb-2">How to make any template ATS-friendly</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Keep one column and standard headings: Professional Summary, Work Experience, Education, Skills.</li>
            <li>Put contact details in the body of the page, not in the Word header or footer.</li>
            <li>Use the job advert&apos;s exact words for skills and job titles; start bullets with action verbs and add numbers.</li>
            <li>Save as PDF (text-based) or .docx. Never upload a scanned image or a photo of your CV.</li>
          </ul>
        </div>
      </section>

      <Lightbox src={preview?.src ?? null} alt={preview?.alt ?? ''} onClose={() => setPreview(null)} />
    </div>
  );
}
