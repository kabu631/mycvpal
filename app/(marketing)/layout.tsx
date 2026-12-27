import React from 'react';
import Link from 'next/link';
import { auth } from '@/auth';
import ScrollToTop from '@/components/scroll-to-top';
import { Logo } from '@/components/brand/Logo';

const SITE = process.env.NEXT_PUBLIC_APP_URL || 'https://mycvfriend.com';

const NAV = [
  { label: 'CV templates', href: '/resume-templates' },
  { label: 'Examples', href: '/resume-examples' },
  { label: 'ATS guide', href: '/ats-guide' },
  { label: 'Blog', href: '/blog' },
  { label: 'Pricing', href: '/pricing' },
];

const FOOTER = [
  {
    title: 'Product',
    links: [
      { label: 'CV builder', href: '/dashboard/builder' },
      { label: 'ATS resume checker', href: '/signup' },
      { label: 'Job tracker', href: '/signup' },
      { label: 'Cover letters', href: '/signup' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Free Word CV templates', href: '/resume-templates' },
      { label: 'CV examples', href: '/resume-examples' },
      { label: 'The ATS guide', href: '/ats-guide' },
      { label: 'Career blog', href: '/blog' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'Refunds', href: '/refund' },
      { label: 'Contact support', href: 'mailto:support@mycvfriend.com' },
    ],
  },
];

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const user = session?.user || null;

  // Organisation + app schema. No ratings: only add aggregateRating once
  // there are real, collected reviews to back it.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE}/#organization`,
        name: 'myCVpal',
        slogan: 'Your Career. Your Story.',
        url: SITE,
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE}/#application`,
        name: 'myCVpal CV Builder & ATS Checker',
        operatingSystem: 'All',
        applicationCategory: 'BusinessApplication',
        offers: { '@type': 'Offer', price: '0.00', priceCurrency: 'USD' },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-paper text-ink-900 flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-ink-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link href="/" aria-label="myCVpal home" className="shrink-0">
            <Logo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[14px] text-ink-700">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-ink-900 underline-offset-[6px] hover:underline decoration-brand-500 decoration-2">
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {!user && (
              <Link href="/login" className="hidden sm:inline-block text-[14px] text-ink-700 hover:text-ink-900 px-3 py-2">
                Sign in
              </Link>
            )}
            <Link
              href={user ? '/dashboard' : '/signup'}
              className="text-[14px] font-semibold text-white bg-ink-900 hover:bg-ink-800 px-4 py-2 rounded-md"
            >
              {user ? 'Open dashboard' : 'Build my CV'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-ink-950 text-ink-200">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo tone="light" tagline />
            <p className="text-sm text-ink-300 max-w-xs leading-relaxed">
              CVs that read well to people and parse cleanly in applicant tracking systems.
            </p>
            <a href="mailto:hello@mycvfriend.com" className="inline-block text-sm text-white underline underline-offset-4 decoration-brand-400">
              hello@mycvfriend.com
            </a>
          </div>
          {FOOTER.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-400 mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm text-ink-100 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-5 text-xs text-ink-400 flex flex-col sm:flex-row gap-2 justify-between">
            <span>© {new Date().getFullYear()} myCVpal</span>
            <span>Your Career. Your Story.</span>
          </div>
        </div>
      </footer>

      <ScrollToTop />
    </div>
  );
}
