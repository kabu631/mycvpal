import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPostBySlug, getAllPosts } from '@/lib/blog';
import { MDXRemote } from 'next-mdx-remote/rsc';
import rehypeHighlight from 'rehype-highlight';
import { Calendar, User, Clock, ArrowLeft, Sparkles, Crown, ArrowRight, Check } from 'lucide-react';
import 'highlight.js/styles/github-dark.css';

interface BlogPostParams {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: BlogPostParams) {
  const post = getPostBySlug(params.slug);
  if (!post) {
    return {
      title: 'Article Not Found - myCVpal',
    };
  }

  return {
    title: `${post.title} - myCVpal Blog`,
    description: post.description,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostParams) {
  const post = getPostBySlug(params.slug);

  if (!post) {
    notFound();
  }

  // Get related posts (exclude current post, take up to 2 items)
  const allPosts = getAllPosts();
  const relatedPosts = allPosts
    .filter(p => p.slug !== post.slug)
    .slice(0, 2);

  // Custom components to pass down to MDX if we want specific wrappers
  const mdxComponents = {
    h1: (props: any) => <h2 className="text-xl font-bold text-white mt-8 mb-4 border-b border-slate-900 pb-2" {...props} />,
    h2: (props: any) => <h3 className="text-lg font-bold text-white mt-6 mb-3" {...props} />,
    h3: (props: any) => <h4 className="text-base font-bold text-slate-200 mt-4 mb-2" {...props} />,
    p: (props: any) => <p className="text-xs text-slate-350 leading-relaxed mb-4 font-sans" {...props} />,
    ul: (props: any) => <ul className="list-disc pl-5 mb-4 text-xs text-slate-350 space-y-1.5" {...props} />,
    ol: (props: any) => <ol className="list-decimal pl-5 mb-4 text-xs text-slate-350 space-y-1.5" {...props} />,
    li: (props: any) => <li className="leading-relaxed" {...props} />,
    blockquote: (props: any) => (
      <blockquote className="border-l-4 border-indigo-500 bg-[#0f1115]/80 px-4 py-3 rounded-r-xl text-xs text-slate-400 italic my-6 leading-relaxed" {...props} />
    ),
    pre: (props: any) => (
      <pre className="bg-[#08090d]/90 border border-slate-850 p-4 rounded-2xl overflow-x-auto text-[10px] leading-relaxed my-6 font-mono font-normal" {...props} />
    ),
    code: (props: any) => <code className="bg-[#0f1115] border border-slate-850 px-1.5 py-0.5 rounded text-[10px] font-mono text-indigo-300" {...props} />,
    a: (props: any) => <Link className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold" {...props} />,
  };

  return (
    <div className="min-h-screen bg-[#07080a] text-slate-100 font-sans selection:bg-indigo-500/30 selection:text-white relative overflow-hidden py-16 px-6">
      {/* Decorative gradients */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-br from-indigo-600/10 to-transparent blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-tr from-violet-600/10 to-transparent blur-[160px] pointer-events-none" />

      <div className="max-w-4xl mx-auto z-10 relative space-y-12">
        {/* Back Link */}
        <div className="flex justify-start">
          <Link 
            href="/blog"
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-3 py-1.5 border border-slate-850 hover:bg-slate-900 rounded-xl transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Career Blog
          </Link>
        </div>

        {/* Article Meta Header */}
        <header className="space-y-4 border-b border-slate-900 pb-8 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-mono text-slate-500">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4 text-indigo-400" /> {new Date(post.publishedDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4 text-indigo-400" /> {post.readTime}
            </span>
            <span className="flex items-center gap-1">
              <User className="w-4 h-4 text-indigo-400" /> {post.author}
            </span>
          </div>
        </header>

        {/* Content splits (Main MDX article text + sidebar CTA card) */}
        <div className="grid md:grid-cols-3 gap-10 items-start">
          {/* Main Article Block */}
          <div className="md:col-span-2 space-y-6">
            <div className="prose prose-invert max-w-none prose-sm">
              <MDXRemote 
                source={post.content}
                components={mdxComponents as any}
                options={{
                  mdxOptions: {
                    rehypePlugins: [rehypeHighlight as any],
                  },
                }}
              />
            </div>
          </div>

          {/* Sidebar CTA Block */}
          <aside className="space-y-6 md:sticky md:top-6">
            <div className="bg-gradient-to-b from-[#111422] to-[#0a0c10] border border-indigo-500/30 rounded-3xl p-6 space-y-6 relative overflow-hidden shadow-xl shadow-indigo-600/5">
              <div className="absolute top-0 right-0 w-[100px] h-[100px] bg-indigo-500/5 blur-xl pointer-events-none" />
              
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-white text-sm">Free ATS Resume Checker</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Analyze your CV alignment score against top technical roles, parse skills, and optimize keywords in seconds.
                </p>
              </div>

              <div className="space-y-2.5 text-[10px] text-slate-350 border-t border-slate-900 pt-4">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Found/Missing Keywords analysis</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>ATS CV Builder with live preview</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Kanban job hunting tracking boards</span>
                </div>
              </div>

              <Link
                href="/signup"
                className="w-full text-center block py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 group active:scale-[0.98]"
              >
                <span>Try Scanner Free</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="border-t border-slate-900 pt-12 space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Crown className="w-4.5 h-4.5 text-yellow-400" /> Recommended Publications
            </h3>

            <div className="grid sm:grid-cols-2 gap-6">
              {relatedPosts.map(p => (
                <div 
                  key={p.slug}
                  className="bg-[#0f1115]/50 border border-slate-850 hover:border-slate-800 rounded-2xl p-5 flex flex-col justify-between transition-all group"
                >
                  <div className="space-y-2">
                    <span className="text-[9px] font-mono text-slate-500">{p.readTime} • by {p.author.split(',')[0]}</span>
                    <h4 className="font-bold text-slate-200 text-xs sm:text-sm group-hover:text-indigo-400 transition-colors leading-tight">
                      <Link href={`/blog/${p.slug}`}>
                        {p.title}
                      </Link>
                    </h4>
                  </div>

                  <Link 
                    href={`/blog/${p.slug}`}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-400 mt-4 self-start hover:text-indigo-300"
                  >
                    Read article &rarr;
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
