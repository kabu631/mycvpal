'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mail, Sparkles, Copy, ExternalLink, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function SalaryNegotiator() {
  const [offerAmount, setOfferAmount] = useState('');
  const [desiredSalary, setDesiredSalary] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [keyAchievements, setKeyAchievements] = useState('');
  const [tone, setTone] = useState('Collaborative');
  
  const [loading, setLoading] = useState(false);
  const [emailText, setEmailText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const outputRef = useRef<HTMLDivElement>(null);

  // Auto-scroll while generating
  useEffect(() => {
    if (loading && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [emailText, loading]);

  const handleGenerate = async () => {
    if (!offerAmount || !desiredSalary) {
      setError('Please provide both the initial offer amount and your desired salary.');
      return;
    }

    setLoading(true);
    setError(null);
    setEmailText('');

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/salary-negotiator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerAmount,
          desiredSalary,
          yearsOfExperience,
          keyAchievements,
          tone
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error('Failed to generate negotiation email.');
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
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.substring(6));
              if (data.choices && data.choices[0].delta && data.choices[0].delta.content) {
                setEmailText((prev) => prev + data.choices[0].delta.content);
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
        setError(err.message || 'An error occurred during generation.');
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(emailText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenGmail = () => {
    const subject = encodeURIComponent('Following up on the offer');
    const body = encodeURIComponent(emailText);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`, '_blank');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Mail className="w-6 h-6 text-indigo-400" /> Salary Negotiator
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Generate a professional counter-offer email to negotiate your salary effectively.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Form Column */}
        <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Initial Offer Amount
              </label>
              <input
                type="text"
                placeholder="e.g. $100,000"
                value={offerAmount}
                onChange={e => setOfferAmount(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Desired Salary
              </label>
              <input
                type="text"
                placeholder="e.g. $115,000"
                value={desiredSalary}
                onChange={e => setDesiredSalary(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Years of Experience
              </label>
              <input
                type="text"
                placeholder="e.g. 5 years"
                value={yearsOfExperience}
                onChange={e => setYearsOfExperience(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Letter Tone
              </label>
              <select
                value={tone}
                onChange={e => setTone(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors"
              >
                <option value="Collaborative">Collaborative & Positive</option>
                <option value="Firm">Firm & Confident</option>
                <option value="Analytical">Data-Driven & Analytical</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Key Achievements for Leverage (Bullet points)
            </label>
            <textarea
              placeholder="- Increased revenue by 20%...&#10;- Lead a team of 5 engineers..."
              value={keyAchievements}
              onChange={e => setKeyAchievements(e.target.value)}
              className="w-full h-32 bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors resize-none"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 text-sm p-3 bg-red-500/10 rounded-xl border border-red-500/20">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={loading ? () => abortControllerRef.current?.abort() : handleGenerate}
            disabled={(!loading && (!offerAmount || !desiredSalary))}
            className={`w-full py-3.5 ${loading ? 'bg-red-500 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-500'} text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none`}
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Stop Generating</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Generate Negotiation Email</>
            )}
          </button>
        </div>

        {/* Preview Column */}
        <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden min-h-[500px]">
          <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-[#0a0b0f]">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Generated Email Draft</span>
            
            {emailText && (
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={handleOpenGmail}
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open in Gmail
                </button>
              </div>
            )}
          </div>
          
          <div ref={outputRef} className="flex-1 p-6 bg-slate-50 dark:bg-[#07080a] overflow-y-auto">
            {emailText || loading ? (
              <div className="font-mono text-sm leading-relaxed text-slate-800 dark:text-slate-300 whitespace-pre-wrap">
                {emailText}
                {loading && (
                  <span className="inline-block w-2 h-3.5 ml-1 bg-indigo-500 animate-pulse align-middle" />
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                <Mail className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm">Your professional email draft will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
