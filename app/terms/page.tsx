import type { Metadata } from 'next';
import Link from 'next/link';
import fs from 'fs';
import path from 'path';

export const metadata: Metadata = {
  title: 'Terms of Service — myCVpal',
  description: 'Read the myCVpal Terms of Service governing your use of our AI resume platform.',
};

function parseLegalMarkdown(content: string) {
  const lines = content.split('\n');
  let title = 'Terms of Service';
  let lastUpdated = 'May 23, 2025';
  let tagline = 'By accessing or using myCVpal ("the Service"), you agree to be bound by these Terms of Service. Please read them carefully.';
  const sections: { title: string; content: string }[] = [];
  let currentSection: { title: string; content: string } | null = null;

  for (let line of lines) {
    line = line.trim();
    if (line.startsWith('# ')) {
      title = line.replace('# ', '');
    } else if (line.startsWith('**Last updated:**') || line.startsWith('Last updated:')) {
      lastUpdated = line.replace('**Last updated:**', '').replace('Last updated:', '').trim();
    } else if (line.startsWith('## ')) {
      if (currentSection) sections.push(currentSection);
      currentSection = { title: line.replace('## ', ''), content: '' };
    } else if (line) {
      if (currentSection) {
        currentSection.content += (currentSection.content ? '\n\n' : '') + line;
      } else if (!line.startsWith('**') && !line.startsWith('Last updated')) {
        tagline = line;
      }
    }
  }
  if (currentSection) sections.push(currentSection);
  return { title, lastUpdated, tagline, sections };
}

export default function TermsPage() {
  const filepath = path.join(process.cwd(), 'content', 'terms.md');
  let fileContent = '';

  if (fs.existsSync(filepath)) {
    fileContent = fs.readFileSync(filepath, 'utf8');
  }

  const { title, lastUpdated, tagline, sections } = parseLegalMarkdown(fileContent);

  return (
    <div className="min-h-screen bg-white dark:bg-[#07080a] text-slate-900 dark:text-slate-100 font-sans">
      <header className="border-b border-slate-200 dark:border-slate-900 px-6 py-4 max-w-4xl mx-auto flex items-center justify-between">
        <Link href="/" className="font-extrabold text-base tracking-tight text-indigo-600">myCVpal</Link>
        <Link href="/" className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">← Back to Home</Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">{title}</h1>
          <p className="text-xs text-slate-500">Last updated: {lastUpdated}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 italic">
            {tagline}
          </p>
        </div>

        {sections.map(section => (
          <div key={section.title} className="space-y-2 border-b border-slate-200 dark:border-slate-900 pb-8 last:border-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{section.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">{section.content}</p>
          </div>
        ))}
      </main>
      <footer className="border-t border-slate-200 dark:border-slate-900 py-6 text-center text-xs text-slate-400">
        <div className="flex justify-center gap-6 mb-2">
          <Link href="/privacy" className="hover:text-slate-600 dark:hover:text-white transition-colors">Privacy Policy</Link>
          <Link href="/refund" className="hover:text-slate-600 dark:hover:text-white transition-colors">Refund Policy</Link>
          <Link href="/pricing" className="hover:text-slate-600 dark:hover:text-white transition-colors">Pricing</Link>
        </div>
        © {new Date().getFullYear()} myCVpal. All rights reserved.
      </footer>
    </div>
  );
}
