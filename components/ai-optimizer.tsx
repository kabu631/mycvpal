'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowRight, Loader2, Copy, FileCode, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as Diff from 'diff';
import { Resume } from '@/types';
import Link from 'next/link';

interface AIOptimizerProps {
  resumes: Resume[];
  initialResumeId?: string;
  initialJobDescription?: string;
}

export default function AIOptimizer({ resumes, initialResumeId = '', initialJobDescription = '' }: AIOptimizerProps) {
  const router = useRouter();
  const [selectedResumeId, setSelectedResumeId] = useState(initialResumeId);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [optimizedText, setOptimizedText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDiff, setShowDiff] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // Send the optimised text to the CV Builder, where AI lays it out in a real template.
  const handleDesignInBuilder = () => {
    try {
      sessionStorage.setItem('builder_import_text', optimizedText);
    } catch {
      /* storage disabled */
    }
    router.push('/dashboard/builder');
  };

  // When resume selection changes, update the text area
  useEffect(() => {
    if (selectedResumeId) {
      const r = resumes.find((res) => res.id === selectedResumeId);
      if (r) {
        setResumeText(r.content_text);
      }
    } else {
      setResumeText('');
    }
  }, [selectedResumeId, resumes]);

  // Pre-fill fields when navigated from another tab (e.g. ATS Scanner)
  useEffect(() => {
    if (initialResumeId) {
      setSelectedResumeId(initialResumeId);
    }
  }, [initialResumeId]);

  useEffect(() => {
    if (initialJobDescription) {
      setJobDescription(initialJobDescription);
    }
  }, [initialJobDescription]);

  // Auto-scroll while generating
  useEffect(() => {
    if (isGenerating && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [optimizedText, isGenerating]);

  const handleOptimize = async () => {
    if (!resumeText.trim() || !jobDescription.trim()) {
      setError('Please provide both your resume text and the job description.');
      return;
    }

    setIsGenerating(true);
    setOptimizedText('');
    setError(null);

    // Cancel any previous requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/optimize-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: resumeText, jobDescription }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to generate optimized resume');
      }

      if (!response.body) {
        throw new Error('No response body stream');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        // DeepSeek returns Server-Sent Events for streaming
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.substring(6));
              if (data.choices && data.choices[0].delta && data.choices[0].delta.content) {
                setOptimizedText((prev) => prev + data.choices[0].delta.content);
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e, line);
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted');
      } else {
        console.error(err);
        setError('An error occurred during optimization.');
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(optimizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderDiff = () => {
    if (!optimizedText || isGenerating) return null;

    const diffs = Diff.diffWords(resumeText, optimizedText);

    return (
      <div className="font-mono text-xs whitespace-pre-wrap leading-relaxed">
        {diffs.map((part, index) => {
          if (part.added) {
            return (
              <span key={index} className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold px-1 rounded">
                {part.value}
              </span>
            );
          }
          if (part.removed) {
            return (
              <span key={index} className="bg-red-500/20 text-red-700 dark:text-red-400 line-through opacity-60 px-1 rounded">
                {part.value}
              </span>
            );
          }
          return <span key={index} className="text-slate-800 dark:text-slate-300">{part.value}</span>;
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-400" /> AI Resume Optimizer
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Surgically rewrite your resume using the STAR method to naturally match the job description keywords.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Column: Inputs */}
        <div className="space-y-4 flex flex-col h-full">
          {/* Resume Selection */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              1. Base Resume
            </label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Start blank or select a resume --</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your existing resume text here..."
              className="w-full h-48 bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 rounded-xl p-4 text-xs font-mono resize-none focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Job Description */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 flex-1 flex flex-col">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              2. Target Job Description
            </label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here..."
              className="w-full flex-1 min-h-[200px] bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 rounded-xl p-4 text-xs font-mono resize-none focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Action Button */}
          <button
            onClick={isGenerating ? handleStopGenerating : handleOptimize}
            disabled={!resumeText.trim() || !jobDescription.trim()}
            className={`w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
              isGenerating
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20 disabled:opacity-50 disabled:pointer-events-none'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Stop Generating
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Optimize Resume Text
              </>
            )}
          </button>
        </div>

        {/* Right Column: Output */}
        <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col h-full min-h-[600px]">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-[#0a0b0f]">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Optimized Output</h3>
            
            {optimizedText && !isGenerating && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowDiff(!showDiff)}
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {showDiff ? 'Show Clean Output' : 'Show Changes (Diff)'}
                </button>
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors flex items-center gap-1.5"
                >
                  {copied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
              </div>
            )}
          </div>

          {/* Content Area */}
          <div 
            ref={outputRef}
            className="flex-1 p-6 overflow-y-auto bg-slate-50 dark:bg-[#07080a]"
          >
            {!optimizedText && !isGenerating ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center">
                  <ArrowRight className="w-8 h-8 opacity-50" />
                </div>
                <p className="text-sm">Your optimized results will appear here.</p>
              </div>
            ) : (
              <div className="relative">
                {showDiff && !isGenerating ? (
                  renderDiff()
                ) : (
                  <div className="font-mono text-xs whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-300">
                    {optimizedText}
                    {isGenerating && (
                      <span className="inline-block w-2 h-3.5 ml-1 bg-indigo-500 animate-pulse align-middle" />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          {optimizedText && !isGenerating && (
            <div className="p-5 border-t border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-[#0a0b0f] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="flex-1 text-xs text-slate-500 dark:text-slate-400">
                  Turn this text into a professionally designed, ATS-friendly CV (PDF / Word) in the CV Builder.
                </p>
                <button
                  onClick={handleDesignInBuilder}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-transform active:scale-[0.98]"
                >
                  <FileCode className="w-3.5 h-3.5" /> Design it in the CV Builder <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
