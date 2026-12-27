import React, { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Logo } from '@/components/brand/Logo';

/**
 * Sign-in / sign-up shell: a solid navy page with the form on the left and
 * real CV pages on the right. The form pages use light-on-dark styles.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink-950 text-slate-100 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-6 sm:px-10 py-7">
        <Link href="/" aria-label="myCVpal home" className="self-start">
          <Logo tone="light" size="sm" />
        </Link>

        <main className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <Suspense
              fallback={
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 rounded-full border-2 border-white/15 border-t-brand-400 animate-spin" />
                </div>
              }
            >
              {children}
            </Suspense>
          </div>
        </main>

        <footer className="text-xs text-ink-400 flex gap-4">
          <span>© {new Date().getFullYear()} myCVpal</span>
          <Link href="/privacy" className="hover:text-ink-200">Privacy</Link>
          <Link href="/terms" className="hover:text-ink-200">Terms</Link>
        </footer>
      </div>

      <aside className="hidden lg:flex relative overflow-hidden bg-ink-900 border-l border-white/5 flex-col justify-end p-12">
        <div className="absolute inset-0" aria-hidden="true">
          {['horizon', 'aurora'].map((id, i) => (
            <div
              key={id}
              className="absolute w-[62%] aspect-[1/1.414] bg-white rounded-[3px] overflow-hidden shadow-2xl"
              style={{ left: ['10%', '34%'][i], top: ['8%', '16%'][i], transform: `rotate(${[-5, 4][i]}deg)` }}
            >
              <Image src={`/cv-templates/${id}.jpg`} alt="" fill sizes="40vw" className="object-cover object-top" />
            </div>
          ))}
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-900 via-ink-900/85 to-transparent" />
        </div>
        <blockquote className="relative max-w-md">
          <p className="font-display text-3xl leading-snug text-white">Your career. Your story.</p>
          <p className="mt-3 text-ink-200 leading-relaxed">Write it once, then shape it for every job you apply to.</p>
        </blockquote>
      </aside>
    </div>
  );
}
