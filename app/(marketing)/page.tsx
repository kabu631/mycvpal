import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Metadata } from 'next';
import { ArrowRight, FileSearch, KanbanSquare, PenLine, Puzzle } from 'lucide-react';
import { publicBilling } from '@/lib/billing';
import { formatMoney } from '@/lib/money';
import { CV_TEMPLATES } from '@/lib/cv/templates';
import { CV_PLAN } from '@/lib/cv/plans';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'ATS-friendly CV builder and resume checker | myCVpal',
  description:
    'Build a CV that reads well to people and parses cleanly in applicant tracking systems. Live preview, 11 templates, free Word CV templates, ATS checker and job tracker.',
  keywords: ['ATS CV builder', 'ATS resume checker', 'free CV templates Word', 'CV builder Nepal', 'resume builder with photo', 'job application tracker'],
  alternates: { canonical: '/' },
};

const FREE_COUNT = CV_TEMPLATES.filter((t) => t.tier === 'free').length;
const PRO_COUNT = CV_TEMPLATES.length - FREE_COUNT;

/** Text extracted from a Horizon CV with pdftotext: what an ATS actually reads. */
const EXTRACTED = `Aarav Sharma
Senior Full-Stack Software Engineer

PROFESSIONAL SUMMARY
Full-stack software engineer with 6 years of
experience building scalable web platforms…

WORK EXPERIENCE
Senior Software Engineer
Everest Digital Labs · Kathmandu, Nepal
• Lead a team of 5 engineers building a
  payments platform processing NPR 4B+…`;

export default async function MarketingLandingPage() {
  const billing = await publicBilling();
  const proMonthly = formatMoney(billing.monthly.perMonth, billing.monthly.currency);

  const faqs = [
    {
      q: 'Will an applicant tracking system read my CV correctly?',
      a: 'Every template prints real, selectable text with standard section headings and no hyphenation. Two-column designs are written so the main column (your name and experience) is read first. We test every template by extracting its text the way a parser would, and check each heading comes out as whole words.',
    },
    {
      q: 'Should I add a photo?',
      a: 'It depends where you apply. In the UK, US and Canada most employers prefer no photo. In Nepal, the Gulf and much of Europe a professional photo is common. The Horizon and Aurora templates have an optional photo slot that you can switch on or off at any time; without a photo they show your initials.',
    },
    {
      q: 'What is free?',
      a: `The CV builder with ${FREE_COUNT} templates and PDF download, ${CV_PLAN.free.savedCvs} CV saved to your account, 10 free Word CV templates, the job tracker and 10 ATS scans. No card needed.`,
    },
    {
      q: 'What does Pro add?',
      a: `${PRO_COUNT} more templates (including the photo designs), Word and LaTeX export, an AI writer that drafts and tailors your CV to each job advert, unlimited scans, cover letters and up to ${CV_PLAN.pro.savedCvs} saved CV versions.`,
    },
    {
      q: 'Who can see my CV?',
      a: 'Only you. CVs are stored in your account; we do not sell data or show your CV to employers. Card payments go through Stripe, and Nepali rupee payments through Khalti or eSewa, so we never see card numbers.',
    },
  ];

  const showcase = ['horizon', 'nova', 'aurora'];

  return (
    <div className="bg-paper text-ink-900">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 pt-14 sm:pt-20 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-8 items-center">
        <div>
          <p className="text-sm font-semibold text-brand-700 mb-5">Your Career. Your Story.</p>
          <h1 className="font-display text-[44px] sm:text-6xl leading-[1.04] tracking-[-0.02em] font-semibold text-ink-950">
            A CV that gets read,
            <br />
            by software <em className="font-normal italic text-brand-700">and</em> by people.
          </h1>
          <p className="mt-6 text-lg text-ink-700 leading-relaxed max-w-xl">
            Fill in what you&apos;ve done and watch it set on a real A4 page. Pick a design, check it against the job advert, and download a PDF that applicant tracking systems parse cleanly.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/dashboard/builder" className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-3 rounded-md">
              Build my CV, free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/resume-templates" className="inline-flex items-center gap-2 text-ink-900 font-semibold px-5 py-3 rounded-md border border-ink-200 hover:border-ink-400 bg-white">
              See all templates
            </Link>
          </div>
          <p className="mt-5 text-sm text-ink-500">Free plan · PDF download · No card needed</p>
        </div>

        {/* Three real CV pages, rendered by the same engine as your download. */}
        <div className="relative h-[430px] sm:h-[520px]" aria-hidden="true">
          {showcase.map((id, i) => (
            <div
              key={id}
              className="absolute w-[58%] sm:w-[54%] aspect-[1/1.414] bg-white shadow-page rounded-[3px] overflow-hidden ring-1 ring-ink-900/5"
              style={{
                left: ['2%', '23%', '44%'][i],
                top: ['9%', '0%', '11%'][i],
                transform: `rotate(${[-4, 0, 3.5][i]}deg)`,
                zIndex: i === 1 ? 3 : 1,
              }}
            >
              <Image src={`/cv-templates/${id}.jpg`} alt="" fill sizes="(max-width: 1024px) 60vw, 320px" className="object-cover object-top" priority={i === 1} />
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="border-y border-ink-100 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14 grid md:grid-cols-3 gap-10">
          {[
            { n: '1', t: 'Start from what you have', d: 'Type it in, load an example for your profession, or paste an old CV and let Pro rebuild it for you.' },
            { n: '2', t: 'Choose how it looks', d: `${CV_TEMPLATES.length} designs, from strictly traditional to a two-column layout with a photo. Change colour, size and section order in a click.` },
            { n: '3', t: 'Match it to the job', d: 'Paste a job advert to see which keywords you are missing, then download a PDF (or Word with Pro).' },
          ].map((s) => (
            <div key={s.n} className="flex gap-4">
              <span className="font-display text-4xl leading-none text-brand-600">{s.n}</span>
              <div>
                <h3 className="font-semibold text-ink-950">{s.t}</h3>
                <p className="mt-1.5 text-[15px] text-ink-600 leading-relaxed">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Templates ────────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <h2 className="font-display text-4xl font-semibold tracking-[-0.015em] text-ink-950">Designs for every kind of application</h2>
            <p className="mt-3 text-ink-600 leading-relaxed">
              Conservative enough for a government post, modern enough for a startup. {FREE_COUNT} are free; the rest come with Pro.
            </p>
          </div>
          <Link href="/resume-templates" className="text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5">
            Free Word templates <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-9">
          {CV_TEMPLATES.map((t) => (
            <Link key={t.id} href={`/dashboard/builder?template=${t.id}`} className="group">
              <div className="relative aspect-[1/1.414] bg-white rounded-[3px] overflow-hidden ring-1 ring-ink-100 group-hover:ring-brand-400 group-hover:shadow-page transition">
                <Image src={`/cv-templates/${t.id}.jpg`} alt={`${t.name} CV template`} fill sizes="(max-width: 640px) 50vw, 260px" className="object-cover object-top" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-semibold text-ink-950">{t.name}</span>
                <span className={`text-xs font-semibold ${t.tier === 'free' ? 'text-emerald-700' : 'text-ink-400'}`}>{t.tier === 'free' ? 'Free' : 'Pro'}</span>
              </div>
              <p className="text-sm text-ink-500 leading-snug">{t.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── ATS, explained plainly ───────────────────────────────────────── */}
      <section className="bg-ink-950 text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.015em]">What &ldquo;ATS-friendly&rdquo; actually means</h2>
            <p className="mt-4 text-ink-200 leading-relaxed">
              An applicant tracking system doesn&apos;t look at your CV. It reads the text inside the PDF, in order, and files it under headings. So we build for that:
            </p>
            <ul className="mt-6 space-y-3.5 text-[15px] text-ink-100">
              {[
                'Real, selectable text: never an image of your CV.',
                'Standard headings like “Work Experience”, extracted as whole words.',
                'Your name and experience come first, even in two-column designs.',
                'No hyphenation, so “management” is never split across lines.',
                'Word and LaTeX exports are single-column, the safest format of all.',
              ].map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-400 shrink-0" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <figure>
            <div className="rounded-md bg-[#06132A] ring-1 ring-white/10 p-5 sm:p-6">
              <pre className="text-[13px] leading-relaxed text-ink-100 whitespace-pre-wrap font-mono">{EXTRACTED}</pre>
            </div>
            <figcaption className="mt-3 text-sm text-ink-300">The text a parser extracts from the Horizon template shown above.</figcaption>
          </figure>
        </div>
      </section>

      {/* ── Everything else ──────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
        <h2 className="font-display text-4xl font-semibold tracking-[-0.015em] text-ink-950 max-w-xl">The rest of the job search, in one place</h2>
        <div className="mt-10 grid sm:grid-cols-2 gap-px bg-ink-100 ring-1 ring-ink-100 rounded-md overflow-hidden">
          {[
            { icon: FileSearch, t: 'ATS checker', d: 'Upload any CV and a job advert. See your match, missing keywords and stronger ways to phrase your bullets.' },
            { icon: KanbanSquare, t: 'Job tracker', d: 'Every application on one board, from saved to offer, with interview dates, contacts and notes.' },
            { icon: PenLine, t: 'Cover letters', d: 'A first draft written from your CV and the advert, ready for you to edit and make your own. (Pro)' },
            { icon: Puzzle, t: 'Chrome extension', d: 'Save a job from LinkedIn, Indeed or Glassdoor to your tracker in one click.' },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="bg-white p-7">
              <Icon className="w-5 h-5 text-brand-600" strokeWidth={1.8} />
              <h3 className="mt-4 font-semibold text-ink-950">{t}</h3>
              <p className="mt-1.5 text-[15px] text-ink-600 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────────── */}
      <section className="border-t border-ink-100 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20 grid lg:grid-cols-[1fr_1.3fr] gap-12">
          <div>
            <h2 className="font-display text-4xl font-semibold tracking-[-0.015em] text-ink-950">Free to write. Pro when you want help.</h2>
            <p className="mt-4 text-ink-600 leading-relaxed">You can write and download a complete CV without paying. Pro is for when you want the AI to draft and tailor it, or want the premium designs.</p>
            <Link href="/pricing" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
              Compare plans, pay in USD or NPR <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="rounded-md ring-1 ring-ink-200 p-6">
              <h3 className="font-semibold text-ink-950">Free</h3>
              <p className="mt-1 font-display text-4xl text-ink-950">$0</p>
              <ul className="mt-5 space-y-2 text-[15px] text-ink-700">
                <li>{FREE_COUNT} CV templates, PDF download</li>
                <li>10 free Word CV templates</li>
                <li>10 ATS scans</li>
                <li>Job tracker</li>
              </ul>
              <Link href="/signup" className="mt-6 block text-center rounded-md border border-ink-300 hover:border-ink-500 py-2.5 text-sm font-semibold">
                Create free account
              </Link>
            </div>
            <div className="rounded-md bg-ink-950 text-white p-6">
              <h3 className="font-semibold">Pro</h3>
              <p className="mt-1 font-display text-4xl">
                {proMonthly}
                <span className="text-base font-sans text-ink-300"> / month</span>
              </p>
              <ul className="mt-5 space-y-2 text-[15px] text-ink-100">
                <li>All {CV_TEMPLATES.length} templates, incl. photo designs</li>
                <li>AI CV writer and job tailoring</li>
                <li>Word and LaTeX export</li>
                <li>Unlimited scans, cover letters</li>
              </ul>
              <Link href="/pricing" className="mt-6 block text-center rounded-md bg-brand-500 hover:bg-brand-400 py-2.5 text-sm font-semibold text-white">
                Get Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-5 sm:px-6 py-20">
        <h2 className="font-display text-4xl font-semibold tracking-[-0.015em] text-ink-950">Questions people ask</h2>
        <div className="mt-8 divide-y divide-ink-100 border-y border-ink-100">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-semibold text-ink-950">
                {f.q}
                <span className="text-brand-600 text-xl leading-none transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[15px] text-ink-600 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Closing ──────────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-20">
        <div className="rounded-md bg-brand-600 text-white px-7 sm:px-10 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-3xl font-semibold">Your next CV is ten minutes away.</p>
            <p className="mt-2 text-brand-100">Start with an example for your profession and make it yours.</p>
          </div>
          <Link href="/dashboard/builder" className="shrink-0 inline-flex items-center gap-2 bg-white text-ink-950 font-semibold px-5 py-3 rounded-md hover:bg-brand-50">
            Open the builder <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
