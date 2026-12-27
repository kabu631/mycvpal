'use client';

import React, { useState, useEffect } from 'react';
import {
  Mic,
  Sparkles,
  ClipboardCheck,
  Clipboard,
  Zap,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  Brain,
  Building2,
  Target,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search
} from 'lucide-react';

import { Resume, JobApplication, InterviewPrep as InterviewPrepType, InterviewPrepQuestion } from '@/types';

interface InterviewPrepProps {
  resumes: Resume[];
  jobs: JobApplication[];
  userId: string;
  initialJob?: JobApplication | null;
}

export default function InterviewPrep({
  resumes,
  jobs,
  userId,
  initialJob
}: InterviewPrepProps) {
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prepData, setPrepData] = useState<InterviewPrepType | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    behavioral: true,
    technical: true,
    research: true,
    pitch: true,
  });
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  // If navigated with a specific job
  useEffect(() => {
    if (initialJob) {
      setSelectedJobId(initialJob.id);
      if (resumes.length > 0 && !selectedResumeId) {
        setSelectedResumeId(resumes[0].id);
      }
    }
  }, [initialJob, resumes]);

  // Load existing prep when job selection changes
  useEffect(() => {
    if (selectedJobId) {
      fetchExistingPrep();
    } else {
      setPrepData(null);
    }
  }, [selectedJobId]);

  const fetchExistingPrep = async () => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/interview-prep?jobApplicationId=${selectedJobId}`);
      if (!res.ok) return;
      const data = await res.json();
      setPrepData(data.interviewPrep as InterviewPrepType | null);
    } catch (err) {
      console.error('Error fetching interview prep:', err);
    }
  };

  const handleGenerate = async () => {
    const resume = resumes.find(r => r.id === selectedResumeId);
    const job = jobs.find(j => j.id === selectedJobId);

    if (!resume || !job) return;

    setLoading(true);
    setError(null);
    setSuccess(null);
    setPrepData(null);

    try {
      const response = await fetch('/api/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resume.content_text,
          jobDescription: job.job_description || '',
          company: job.company,
          jobTitle: job.job_title,
          jobApplicationId: job.id,
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || 'Failed to generate interview prep.');
      }

      const result = await response.json();
      setPrepData(result.interviewPrep);
      setSuccess('Interview preparation generated successfully!');

      // GA4 Analytics tracking
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'interview_prep_generated');
      }
    } catch (err: unknown) {
      console.error(err);
      setError((err as Error).message || 'Interview prep generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleQuestion = (id: string) => {
    setExpandedQuestions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyAllPrep = () => {
    if (!prepData) return;

    let text = '=== INTERVIEW PREPARATION ===\n\n';

    text += '--- BEHAVIORAL QUESTIONS ---\n\n';
    prepData.behavioral.forEach((q, i) => {
      text += `${i + 1}. ${q.question}\n`;
      q.talkingPoints.forEach(tp => {
        text += `   • ${tp}\n`;
      });
      text += '\n';
    });

    text += '--- TECHNICAL QUESTIONS ---\n\n';
    prepData.technical.forEach((q, i) => {
      text += `${i + 1}. ${q.question}\n`;
      q.talkingPoints.forEach(tp => {
        text += `   • ${tp}\n`;
      });
      text += '\n';
    });

    text += '--- COMPANY RESEARCH ---\n\n';
    prepData.company_research.forEach((r, i) => {
      text += `${i + 1}. ${r}\n`;
    });

    text += '\n--- ELEVATOR PITCH ---\n\n';
    text += prepData.elevator_pitch;

    handleCopy(text, 'all');
  };

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Mic className="w-6 h-6 text-indigo-400" /> AI Interview Prep
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Get fully prepared with AI-generated behavioral questions, technical deep-dives, company research prompts, and a tailored elevator pitch.
        </p>
      </div>

      {/* Config Panel */}
      <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="grid md:grid-cols-2 gap-6 items-end">
          {/* Resume Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Your Resume Profile
            </label>
            <select
              value={selectedResumeId}
              onChange={e => setSelectedResumeId(e.target.value)}
              disabled={loading}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50"
            >
              <option value="">-- Choose Profile --</option>
              {resumes.map(r => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </div>

          {/* Job Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Target Job Application
            </label>
            <select
              value={selectedJobId}
              onChange={e => setSelectedJobId(e.target.value)}
              disabled={loading}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50"
            >
              <option value="">-- Choose Job --</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.job_title} at {j.company}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Generate trigger */}
        <div className="flex flex-col sm:flex-row items-center gap-4 justify-between border-t border-slate-200 dark:border-slate-900 pt-6 mt-6">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {prepData
              ? '✨ Saved interview prep detected for this application.'
              : '🎯 Ready to generate. Custom behavioral & technical questions will be crafted from your resume.'}
          </span>

          <button
            onClick={handleGenerate}
            disabled={loading || !selectedResumeId || !selectedJobId}
            className="w-full sm:w-auto px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:pointer-events-none group"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generating prep...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" /> {prepData ? 'Regenerate Prep' : 'Generate Interview Prep'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl text-sm">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Generating Loader */}
      {loading && (
        <div className="bg-[#0f1115]/30 border border-slate-200 dark:border-slate-900 rounded-3xl p-16 flex flex-col items-center justify-center min-h-[340px] relative overflow-hidden">

          <div className="w-24 h-24 rounded-full border-4 border-indigo-200 dark:border-indigo-500/20 border-t-violet-500 animate-spin flex items-center justify-center mb-8 relative shadow-lg shadow-violet-500/10">
            <div className="w-16 h-16 rounded-full border border-indigo-500/20 border-b-indigo-500 animate-reverse-spin flex items-center justify-center">
              <Brain className="w-6 h-6 text-violet-400" />
            </div>
          </div>

          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">Crafting Interview Strategy</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-[320px]">
            DeepSeek is analyzing your resume against the job description to generate tailored interview questions and preparation materials.
          </p>

          {/* Animated progress dots */}
          <div className="flex gap-1.5 mt-6">
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && prepData && (
        <div className="space-y-6 animate-fade-in">
          {/* Header with Copy All */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Interview Preparation — {selectedJob?.job_title} at {selectedJob?.company}
              </h3>
            </div>
            <button
              onClick={copyAllPrep}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all"
            >
              {copied === 'all' ? (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5" /> Copied!
                </>
              ) : (
                <>
                  <Clipboard className="w-3.5 h-3.5" /> Copy All
                </>
              )}
            </button>
          </div>

          {/* Behavioral Questions */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection('behavioral')}
              className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-[#0a0c10]/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
                  <MessageSquare className="w-4.5 h-4.5 text-violet-400" />
                </div>
                <div className="text-left">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Behavioral Questions</h4>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">{prepData.behavioral.length} STAR-Method Questions</span>
                </div>
              </div>
              {expandedSections.behavioral ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {expandedSections.behavioral && (
              <div className="border-t border-slate-200 dark:border-slate-900 divide-y divide-slate-200 dark:divide-slate-900/60">
                {prepData.behavioral.map((q: InterviewPrepQuestion, idx: number) => {
                  const qId = `b-${idx}`;
                  return (
                    <div key={qId} className="group">
                      <button
                        onClick={() => toggleQuestion(qId)}
                        className="w-full flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-[#08090d]/50 transition-colors text-left"
                      >
                        <div className="w-6 h-6 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold leading-relaxed flex-1">{q.question}</span>
                        {expandedQuestions[qId]
                          ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        }
                      </button>

                      {expandedQuestions[qId] && (
                        <div className="px-4 pb-4 pl-[52px] space-y-2 animate-fade-in">
                          <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Suggested Talking Points</span>
                          <ul className="space-y-1.5">
                            {q.talkingPoints.map((tp: string, tpIdx: number) => (
                              <li key={tpIdx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                <span className="w-1.5 h-1.5 rounded-full bg-violet-500/60 shrink-0 mt-1.5" />
                                <span>{tp}</span>
                              </li>
                            ))}
                          </ul>
                          <button
                            onClick={() => handleCopy(`Q: ${q.question}\n\nTalking Points:\n${q.talkingPoints.map(t => `• ${t}`).join('\n')}`, qId)}
                            className="text-[10px] text-indigo-400 font-bold hover:text-indigo-300 mt-2 flex items-center gap-1"
                          >
                            {copied === qId ? <><ClipboardCheck className="w-3 h-3" /> Copied</> : <><Clipboard className="w-3 h-3" /> Copy Question</>}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Technical Questions */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection('technical')}
              className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-[#0a0c10]/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <Brain className="w-4.5 h-4.5 text-indigo-400" />
                </div>
                <div className="text-left">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Technical Questions</h4>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">{prepData.technical.length} Role-Specific Questions</span>
                </div>
              </div>
              {expandedSections.technical ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {expandedSections.technical && (
              <div className="border-t border-slate-200 dark:border-slate-900 divide-y divide-slate-200 dark:divide-slate-900/60">
                {prepData.technical.map((q: InterviewPrepQuestion, idx: number) => {
                  const qId = `t-${idx}`;
                  return (
                    <div key={qId} className="group">
                      <button
                        onClick={() => toggleQuestion(qId)}
                        className="w-full flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-[#08090d]/50 transition-colors text-left"
                      >
                        <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold leading-relaxed flex-1">{q.question}</span>
                        {expandedQuestions[qId]
                          ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        }
                      </button>

                      {expandedQuestions[qId] && (
                        <div className="px-4 pb-4 pl-[52px] space-y-2 animate-fade-in">
                          <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Key Discussion Points</span>
                          <ul className="space-y-1.5">
                            {q.talkingPoints.map((tp: string, tpIdx: number) => (
                              <li key={tpIdx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500/60 shrink-0 mt-1.5" />
                                <span>{tp}</span>
                              </li>
                            ))}
                          </ul>
                          <button
                            onClick={() => handleCopy(`Q: ${q.question}\n\nKey Points:\n${q.talkingPoints.map(t => `• ${t}`).join('\n')}`, qId)}
                            className="text-[10px] text-indigo-400 font-bold hover:text-indigo-300 mt-2 flex items-center gap-1"
                          >
                            {copied === qId ? <><ClipboardCheck className="w-3 h-3" /> Copied</> : <><Clipboard className="w-3 h-3" /> Copy Question</>}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Company Research & Elevator Pitch — Side by Side */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Company Research */}
            <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('research')}
                className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-[#0a0c10]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                    <Search className="w-4.5 h-4.5 text-amber-400" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Company Research</h4>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">{prepData.company_research.length} Areas to Explore</span>
                  </div>
                </div>
                {expandedSections.research ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>

              {expandedSections.research && (
                <div className="border-t border-slate-200 dark:border-slate-900 p-5 space-y-3">
                  {prepData.company_research.map((item: string, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 bg-slate-50 dark:bg-[#08090d]/80 border border-slate-200 dark:border-slate-900 rounded-xl p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                    >
                      <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Elevator Pitch */}
            <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('pitch')}
                className="w-full flex items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-[#0a0c10]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <Target className="w-4.5 h-4.5 text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Elevator Pitch</h4>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">30-Second Tailored Pitch</span>
                  </div>
                </div>
                {expandedSections.pitch ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>

              {expandedSections.pitch && (
                <div className="border-t border-slate-200 dark:border-slate-900 p-5 space-y-4">
                  <div className="bg-emerald-50/40 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-500/10 rounded-xl p-5">
                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      &ldquo;{prepData.elevator_pitch}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      {prepData.elevator_pitch.split(/\s+/).length} words
                    </span>
                    <button
                      onClick={() => handleCopy(prepData.elevator_pitch, 'pitch')}
                      className="text-[10px] text-indigo-400 font-bold hover:text-indigo-300 flex items-center gap-1"
                    >
                      {copied === 'pitch' ? <><ClipboardCheck className="w-3 h-3" /> Copied</> : <><Clipboard className="w-3 h-3" /> Copy Pitch</>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer metadata */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            <span>Generated {new Date(prepData.created_at).toLocaleString()}</span>
            <span>Powered by DeepSeek AI</span>
          </div>
        </div>
      )}

      {/* Awaiting selection prompt */}
      {!loading && !prepData && (
        <div className="border border-slate-200 dark:border-slate-900 rounded-3xl p-16 text-center bg-[#0a0c10]/40 flex flex-col items-center">
          <HelpCircle className="w-12 h-12 text-slate-650 mb-4" />
          <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">Awaiting interview prep configuration</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[320px] mx-auto">
            Choose a resume and job application from the inputs above to generate your personalized interview preparation materials.
          </p>
        </div>
      )}
    </div>
  );
}
