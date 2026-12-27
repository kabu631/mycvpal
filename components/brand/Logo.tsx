import React from 'react';

/**
 * myCVpal logo, drawn as SVG so it stays crisp at any size and works on
 * light and dark backgrounds.
 *
 *   <LogoMark />                     icon only
 *   <Logo />                         icon + wordmark
 *   <Logo tagline />                 icon + wordmark + "Your Career. Your Story."
 *   <Logo tone="light" />            for navy / dark backgrounds
 */

const NAVY = '#0D2853';
const BLUE = '#0A7BE0';
const GREY = '#9AA3AE';

export function LogoMark({ className = 'h-9 w-9', tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  const stroke = tone === 'light' ? '#FFFFFF' : NAVY;
  const lines = tone === 'light' ? 'rgba(255,255,255,.55)' : GREY;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      {/* swoosh */}
      <path d="M5 49c6 9 25 9 41-1 9-6 15-13 13-18-2 8-14 17-27 21-11 3-21 2-27-2z" fill={BLUE} />
      {/* page, slightly tilted like the original */}
      <g transform="rotate(-6 32 30)">
        <path d="M17 8h22l11 11v28a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" fill="#FFFFFF" stroke={stroke} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M39 8v9a2 2 0 0 0 2 2h9z" fill={BLUE} />
        <circle cx="24.5" cy="21" r="4" fill={NAVY} />
        <path d="M17.5 33a7 7 0 0 1 14 0z" fill={NAVY} />
        <rect x="34" y="24" width="10" height="2.6" rx="1.3" fill={lines} />
        <rect x="34" y="29.5" width="9" height="2.6" rx="1.3" fill={lines} />
        <rect x="18" y="37.5" width="25" height="2.6" rx="1.3" fill={lines} />
        <rect x="18" y="43" width="18" height="2.6" rx="1.3" fill={lines} />
      </g>
    </svg>
  );
}

export function Logo({
  tagline = false,
  tone = 'dark',
  className = '',
  size = 'md',
}: {
  tagline?: boolean;
  tone?: 'dark' | 'light';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const word = tone === 'light' ? 'text-white' : 'text-ink-900';
  const cv = tone === 'light' ? 'text-brand-300' : 'text-[#0A7BE0]';
  const sub = tone === 'light' ? 'text-white/70' : 'text-ink-700/80';
  const mark = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-[22px]';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={mark} tone={tone} />
      <span className="flex flex-col leading-none">
        <span className={`${text} font-extrabold tracking-[-0.035em] ${word}`} aria-label="myCVpal">
          my<span className={cv}>CV</span>pal
        </span>
        {tagline ? <span className={`mt-1 text-[10px] font-medium tracking-[0.14em] uppercase ${sub}`}>Your Career. Your Story.</span> : null}
      </span>
    </span>
  );
}

export default Logo;
