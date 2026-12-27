'use client';

import React, { useState, useEffect } from 'react';
import Script from 'next/script';

export default function CookieConsent() {
  const [consent, setConsent] = useState<string | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    try {
      const savedConsent = localStorage.getItem('mycvfriend_cookies_consent');
      setConsent(savedConsent);
      if (!savedConsent) {
        setShowBanner(true);
      }
    } catch (err) {
      console.error('Failed to read localStorage cookie preference:', err);
    }
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem('mycvfriend_cookies_consent', 'accepted');
      setConsent('accepted');
      setShowBanner(false);
      
      // Update gtag consent state if loaded
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('consent', 'update', {
          analytics_storage: 'granted'
        });
      }
    } catch (err) {
      console.error('Failed to save localStorage cookie preference:', err);
    }
  };

  const handleDecline = () => {
    try {
      localStorage.setItem('mycvfriend_cookies_consent', 'declined');
      setConsent('declined');
      setShowBanner(false);
    } catch (err) {
      console.error('Failed to save localStorage cookie preference:', err);
    }
  };

  const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-PLACEHOLDER-ID';

  return (
    <>
      {/* Load GA4 script dynamically ONLY if cookies accepted */}
      {consent === 'accepted' && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}', {
                page_path: window.location.pathname,
              });
            `}
          </Script>
        </>
      )}

      {/* Floating GDPR compliance banner */}
      {showBanner && (
        <div
          role="region"
          aria-label="Cookie choice"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-md z-50 bg-white text-ink-900 ring-1 ring-ink-200 rounded-md shadow-page p-4 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <p className="text-[13px] leading-snug text-ink-700 flex-1">
            We use a sign-in cookie, and with your OK, Google Analytics to see which pages help. <a href="/privacy" className="underline underline-offset-2">Privacy</a>
          </p>
          <div className="flex gap-2 shrink-0 text-[13px] font-semibold">
            <button onClick={handleDecline} className="px-3 py-1.5 rounded-md ring-1 ring-ink-200 hover:ring-ink-400">
              No thanks
            </button>
            <button onClick={handleAccept} className="px-3 py-1.5 rounded-md bg-ink-900 hover:bg-ink-800 text-white">
              Allow
            </button>
          </div>
        </div>
      )}
    </>
  );
}
