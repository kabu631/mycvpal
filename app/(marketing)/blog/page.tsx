import React from 'react';
import Link from 'next/link';
import { getAllPosts } from '@/lib/blog';
import { Sparkles, Calendar, User, Clock, ArrowRight } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Career Blog & ATS Optimization Insights - myCVpal',
  description: 'Read the latest technical recruitment insights, how to beat ATS screeners, LaTeX resume layouts, and automated career tracking guides on the myCVpal Career Blog.',
  alternates: {
    canonical: '/blog',
  },
};

export default async function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900 relative overflow-hidden py-16 px-6">
      {/* Decorative gradients */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-br from-indigo-100/60 to-transparent blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-tr from-violet-100/60 to-transparent blur-[160px] pointer-events-none" />

      <div className="max-w-5xl mx-auto z-10 relative space-y-12">
        {/* Intro */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full text-xs font-bold font-mono tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Career Hub
          </span>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-900 leading-tight">
            myCVpal{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600">
              Career Blog
            </span>
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
            Expert insights, tactical guidelines, and tech-recruiting analysis. Optimize your documents, pass applicant tracking systems, and land your dream interviews.
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-20 bg-slate-50 border border-slate-200 rounded-3xl text-xs text-slate-400 max-w-lg mx-auto">
            Awaiting starter career blog publications. Check back shortly!
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-8 pt-6">
            {posts.map((post, idx) => (
              <article
                key={post.slug}
                className={`bg-white border border-slate-200 hover:border-indigo-300 rounded-3xl p-6 transition-all duration-300 hover:translate-y-[-4px] flex flex-col justify-between group shadow-sm hover:shadow-md relative overflow-hidden ${
                  idx === 0 ? 'sm:col-span-2 bg-gradient-to-b from-indigo-50/50 to-white border-indigo-100' : ''
                }`}
              >
                {idx === 0 && (
                  <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-indigo-100/40 blur-2xl pointer-events-none" />
                )}

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" /> {new Date(post.publishedDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" /> {post.readTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-indigo-400" /> {post.author}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className={`font-black text-slate-900 ${idx === 0 ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'} group-hover:text-indigo-600 transition-colors`}>
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{post.description}</p>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 mt-6 flex justify-between items-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold font-mono">
                    Article
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 group-hover:text-indigo-500 transition-colors"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
