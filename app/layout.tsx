import type { Metadata } from "next";
import localFont from "next/font/local";
import { Public_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { CookieConsent } from "@/components";

// Public Sans for UI text, Source Serif 4 for headlines: the same serif the
// Classic CV template uses, so the site and the CVs feel like one product.
const sans = Public_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Source_Serif_4({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["400", "600", "700"] });
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://mycvfriend.com';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "myCVpal — ATS-friendly CV builder and resume checker",
    template: "%s | myCVpal",
  },
  description: "Your career. Your story. Build a CV that reads well to people and parses cleanly in applicant tracking systems, check it against any job advert, and track every application.",
  keywords: ["ATS resume checker", "LaTeX resume builder", "resume scanner free", "AI cover letter", "job application tracker", "resume optimizer", "beat ATS", "resume keywords"],
  authors: [{ name: 'myCVpal' }],
  creator: 'myCVpal',
  openGraph: {
    title: "myCVpal — ATS-friendly CV builder and resume checker",
    description: "Your career. Your story. Build a clean, ATS-friendly CV, check it against any job advert and track every application.",
    url: APP_URL,
    siteName: "myCVpal",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "myCVpal — ATS-friendly CV builder and resume checker",
    description: "Your career. Your story. ATS-friendly CVs, job matching and application tracking.",
    site: "@mycvfriend",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Theme initializer — must run before paint to avoid flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var savedTheme = localStorage.getItem('mycvfriend_theme');
                  if (savedTheme === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />

        {/* Google Analytics is loaded by <CookieConsent /> only after the visitor allows it. */}
      </head>
      <body
        className={`${sans.variable} ${display.variable} ${geistMono.variable} font-sans antialiased`}
      >
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
