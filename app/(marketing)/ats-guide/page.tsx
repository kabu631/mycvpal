import React from 'react';
import Link from 'next/link';
import { Sparkles, BookOpen, ArrowRight, Info, Check } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'The Ultimate ATS Guide 2026: Beat the Screeners - myCVpal',
  description: 'Unpack the technical mechanics of Applicant Tracking Systems. Read our expert, comprehensive ATS guide for optimizing resumes and passing auto-screeners.',
  alternates: {
    canonical: '/ats-guide',
  },
};

export default function AtsGuidePage() {
  const steps = [
    {
      num: '01',
      title: 'Optical Character & Layout Parsing',
      desc: 'When you submit a file, the ATS uses parser libraries (like pdf-parse or OCR engines) to strip margins, text styling, and columns, converting the document into raw text strings. Complex graphic shapes, floating text frames, or unparsable tables cause the text flow to blend, making it completely unreadable to the scanner.',
    },
    {
      num: '02',
      title: 'Noun Keyword Analysis',
      desc: 'The parsed text is evaluated against the target job posting to extract nouns representing technical skills, methodologies, frameworks, languages, and certifications. If the employer specifies "TypeScript" and your resume lists "JS/ES6", the ATS marks the credential as missing because it lacks an exact semantic match.',
    },
    {
      num: '03',
      title: 'Temporal Experience Calculations',
      desc: 'The ATS looks for calendar dates next to job titles to compute your total years of experience in specific roles. Formatting dates in unusual formats or placing dates far from company headers can cause the algorithm to misread durations, scoring you below requirements.',
    },
    {
      num: '04',
      title: 'Algorithmic Score Grading',
      desc: 'By weighing missing keyword nouns and years of experience, the ATS generates an overall compatibility percentage (from 0% to 100%). Applications with scores under 75% are usually bypassed automatically by default recruiter configurations, never receiving human evaluation.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900 relative overflow-hidden py-16 px-6">
      {/* Decorative gradients */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-br from-indigo-100/60 to-transparent blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-tr from-violet-100/60 to-transparent blur-[160px] pointer-events-none" />

      <div className="max-w-4xl mx-auto z-10 relative space-y-12">
        {/* Breadcrumb Header */}
        <header className="border-b border-slate-200 pb-6 text-center sm:text-left space-y-3">
          <div className="flex justify-center sm:justify-start items-center gap-1.5 text-xs text-indigo-600 font-mono font-bold uppercase">
            <BookOpen className="w-4 h-4" /> Career Academy
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-tight">
            The Ultimate{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600">
              ATS Guide 2026
            </span>
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Unpack the backend algorithms, parsing frameworks, and keyword ranking formulas used by modern recruiters. Learn how to beat corporate filters and land interviews.
          </p>
        </header>

        {/* Introduction Warning Card */}
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-3xl flex items-start gap-4 shadow-sm">
          <Info className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-800">Did you know?</h3>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Nearly <strong>75% of all job applications are filtered out automatically</strong> by applicant tracking systems before a hiring manager ever looks at the files. The primary cause is not a lack of talent, but formatting blocks and missing skill keywords.
            </p>
          </div>
        </div>

        {/* How It Works Steps Grid */}
        <section className="space-y-8">
          <h2 className="text-xl font-bold text-slate-900">How Applicant Tracking Systems Work</h2>
          
          <div className="grid gap-6">
            {steps.map((s, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 hover:border-indigo-200 p-6 rounded-3xl flex gap-5 items-start transition-all shadow-sm hover:shadow-md"
              >
                <span className="text-2xl font-black font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-2xl w-12 h-12 flex items-center justify-center shrink-0">
                  {s.num}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Optimizing checklist */}
        <section className="bg-slate-50 border border-slate-200 rounded-3xl p-8 space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Golden Rules for Passing ATS Screeners</h2>
          
          <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-600">
            {[
              'Use simple, linear, single-column text layouts.',
              'Upload exclusively in standard PDF or DOCX file formats.',
              'Stick to standard headers like "Work Experience" or "Key Skills".',
              'Match nouns (languages, tools, libraries) exactly to the posting.',
              'Spell out abbreviations alongside acronyms (e.g., "AWS (Amazon Web Services)").',
              'Check your parsed stream in a resume scanner free tool before applying.',
            ].map((rule, idx) => (
              <div key={idx} className="flex gap-2.5 items-start leading-relaxed">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action */}
        <section className="text-center bg-gradient-to-b from-indigo-50 to-white border border-indigo-100 rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-indigo-100/40 blur-2xl pointer-events-none" />
          
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">Beat ATS Software Free Today</h3>
          <p className="text-slate-500 text-xs max-w-md mx-auto leading-relaxed mb-6">
            Log your applications in our visual pipeline, test keyword compatibilities in seconds, and build an ATS-friendly CV with live preview.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link
              href="/signup"
              className="w-full sm:w-auto px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 group"
            >
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/resume-examples"
              className="w-full sm:w-auto px-6 py-3.5 bg-white border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-600 text-xs font-bold rounded-xl transition-all"
            >
              Inspect Resume Examples
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
