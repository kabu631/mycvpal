'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Sparkles,
  ClipboardCheck,
  Clipboard,
  Zap,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  BookOpen,
  Edit2,
  Save,
  Loader2,
  Download
} from 'lucide-react';

import { Resume, JobApplication, CoverLetter } from '@/types';

interface CoverLetterWorkspaceProps {
  resumes: Resume[];
  jobs: JobApplication[];
  userId: string;
  initialJob?: JobApplication | null;
  onJobsChange: (jobs: JobApplication[]) => void;
}

export default function CoverLetterWorkspace({
  resumes,
  jobs,
  userId,
  initialJob,
  onJobsChange
}: CoverLetterWorkspaceProps) {
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [letterContent, setLetterContent] = useState('');
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [existingLetter, setExistingLetter] = useState<CoverLetter | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [keyPoints, setKeyPoints] = useState('');
  const [tone, setTone] = useState('Professional');
  const abortControllerRef = useRef<AbortController | null>(null);

  const [tempJobDesc, setTempJobDesc] = useState('');
  const [savingJobDesc, setSavingJobDesc] = useState(false);

  useEffect(() => {
    setTempJobDesc('');
  }, [selectedJobId]);

  // If navigated from ATS Scanner with a specific job
  useEffect(() => {
    if (initialJob) {
      setSelectedJobId(initialJob.id);
      // Auto select first resume if available
      if (resumes.length > 0 && !selectedResumeId) {
        setSelectedResumeId(resumes[0].id);
      }
    }
  }, [initialJob, resumes]);

  // Load existing cover letter if selectedJobId changes
  useEffect(() => {
    if (selectedJobId) {
      fetchExistingLetter();
    } else {
      setLetterContent('');
      setExistingLetter(null);
      setIsEditing(false);
    }
  }, [selectedJobId]);

  const fetchExistingLetter = async () => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/cover-letters?jobId=${selectedJobId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.coverLetter) {
        setExistingLetter(data.coverLetter as CoverLetter);
        setLetterContent(data.coverLetter.content);
        setIsEditing(false);
      } else {
        setExistingLetter(null);
        setLetterContent('');
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Error fetching cover letter:', err);
    }
  };

  const handleGenerate = async (overrideJobDesc?: string) => {
    const resume = resumes.find(r => r.id === selectedResumeId);
    const job = jobs.find(j => j.id === selectedJobId);

    if (!resume || !job) return;

    const descToUse = overrideJobDesc || job.job_description;
    if (!descToUse) {
      setError('Job application lacks a job description to generate cover letter against.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setLetterContent('');

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resume.content_text,
          jobDescription: descToUse,
          company: job.company,
          jobTitle: job.job_title,
          keyPoints,
          tone
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error('Failed to generate cover letter.');
      }

      if (!response.body) {
        throw new Error('No response body stream');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      setIsEditing(true);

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
                setLetterContent((prev) => prev + data.choices[0].delta.content);
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e, line);
            }
          }
        }
      }
      
      // GA4 Analytics tracking event trigger
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'cover_letter_generated');
      }
      
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted');
      } else {
        console.error(err);
        setError(err.message || 'Cover letter generation failed.');
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSaveAndGenerate = async () => {
    if (!selectedJobId || !tempJobDesc.trim()) return;
    setSavingJobDesc(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${selectedJobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_description: tempJobDesc }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save job description.');
      }
      const updatedJobs = jobs.map(j =>
        j.id === selectedJobId ? { ...j, job_description: tempJobDesc } : j
      );
      onJobsChange(updatedJobs);
      setTimeout(() => { handleGenerate(tempJobDesc); }, 100);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to save job description.');
    } finally {
      setSavingJobDesc(false);
    }
  };

  const handleSave = async () => {
    if (!selectedJobId || !letterContent.trim()) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (existingLetter) {
        const res = await fetch('/api/cover-letters', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: existingLetter.id, content: letterContent }),
        });
        if (!res.ok) throw new Error('Failed to update cover letter.');
        setSuccess('Cover letter updated successfully.');
      } else {
        const res = await fetch('/api/cover-letters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobApplicationId: selectedJobId, content: letterContent }),
        });
        if (!res.ok) throw new Error('Failed to save cover letter.');
        const data = await res.json();
        setExistingLetter(data.coverLetter as CoverLetter);
        setSuccess('Cover letter saved successfully.');
      }
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      setError('Failed to save cover letter.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(letterContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Cover Letter</title>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
              pre { white-space: pre-wrap; font-family: inherit; }
            </style>
          </head>
          <body>
            <pre>${letterContent}</pre>
            <script>window.print(); setTimeout(() => window.close(), 500);</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const targetJob = jobs.find(j => j.id === selectedJobId);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-400" /> AI Cover Letter Workspace
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Craft high-converting cover letters. DeepSeek reviews your skills against job specs to compose tailored applications.
        </p>
      </div>

      {/* Config Panel */}
      <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="grid md:grid-cols-2 gap-6 items-end">
          {/* Resume Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Target Resume Profile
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
              Associated Job Posting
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

        <div className="grid md:grid-cols-2 gap-6 items-start mt-6">
          {/* Tone Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Letter Tone
            </label>
            <select
              value={tone}
              onChange={e => setTone(e.target.value)}
              disabled={loading}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50"
            >
              <option value="Professional">Professional & Formal</option>
              <option value="Friendly">Friendly & Enthusiastic</option>
              <option value="Confident">Confident & Assertive</option>
            </select>
          </div>

          {/* Key Points */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Key Points to Emphasize (Optional)
            </label>
            <textarea
              value={keyPoints}
              onChange={e => setKeyPoints(e.target.value)}
              disabled={loading}
              placeholder="e.g. Highlight my 5 years at Google, mention I recently moved to London..."
              className="w-full h-24 bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50 resize-none"
            />
          </div>
        </div>

        {/* Generate / Run trigger */}
        <div className="flex flex-col sm:flex-row items-center gap-4 justify-between border-t border-slate-200 dark:border-slate-900 pt-6 mt-6">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {existingLetter 
              ? '✨ Saved cover letter detected for this application.' 
              : '🚀 Ready to generate. A custom cover letter will be draft in markdown format.'}
          </span>

          {(!targetJob || targetJob.job_description) && (
            <button
              onClick={loading ? () => abortControllerRef.current?.abort() : () => handleGenerate()}
              disabled={(!loading && (!selectedResumeId || !selectedJobId))}
              className={`w-full sm:w-auto px-6 py-3 ${loading ? 'bg-red-500 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-500'} text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:pointer-events-none group`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Stop Generating
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" /> {existingLetter ? 'Regenerate Cover Letter' : 'Generate Cover Letter'}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Self-Healing Missing Job Description Input Card */}
      {selectedJobId && targetJob && !targetJob.job_description && (
        <div className="bg-amber-500/5 border border-amber-500/20 dark:bg-amber-500/5 dark:border-amber-500/20 rounded-2xl p-6 space-y-4 animate-fade-in">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400">Missing Job Description</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                To generate a personalized cover letter, we need the job description to align your resume with. Paste it below to save it and generate the letter.
              </p>
            </div>
          </div>
          <div>
            <textarea
              value={tempJobDesc}
              onChange={e => setTempJobDesc(e.target.value)}
              disabled={savingJobDesc || loading}
              placeholder="Paste the job description or requirements here..."
              className="w-full min-h-[140px] bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50 mt-1"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveAndGenerate}
              disabled={savingJobDesc || loading || !tempJobDesc.trim() || !selectedResumeId}
              className="w-full sm:w-auto px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:pointer-events-none group"
            >
              {savingJobDesc ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving & Generating...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" /> Save Description & Generate Letter
                </>
              )}
            </button>
          </div>
        </div>
      )}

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

      {/* Generating Loader & UI */}
      {loading && !letterContent && (
        <div className="bg-[#0f1115]/30 border border-slate-200 dark:border-slate-900 rounded-3xl p-16 flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-6">
            <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">Composing Strategic Pitch Letter</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-[280px]">
            DeepSeek is review-matching metrics and styling the paragraph structure.
          </p>
        </div>
      )}

      {/* Main Workspace Editor */}
      {(letterContent || isEditing) && (
        <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col shadow-xl overflow-hidden animate-fade-in">
          {/* Editor Header Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-900 p-4 bg-white dark:bg-[#0a0b0f]">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Generated Cover Letter Pitch</span>
            </div>

            <div className="flex items-center gap-2">
              {isEditing ? (
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold transition-all"
                >
                  <Save className="w-3.5 h-3.5" /> Save Changes
                </button>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-350 hover:text-slate-900 dark:text-white rounded-xl text-xs font-semibold transition-all"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit Text
                </button>
              )}

              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all"
              >
                {copied ? (
                  <>
                    <ClipboardCheck className="w-3.5 h-3.5" /> Copied!
                  </>
                ) : (
                  <>
                    <Clipboard className="w-3.5 h-3.5" /> Copy Text
                  </>
                )}
              </button>

              <button
                onClick={handleDownloadPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold transition-all"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          </div>

          {/* Text Area / Render */}
          {isEditing ? (
            <textarea
              rows={16}
              value={letterContent}
              onChange={e => setLetterContent(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#07080a] p-6 text-xs text-slate-800 dark:text-slate-200 font-mono leading-relaxed border-none focus:outline-none focus:ring-0 min-h-[400px]"
            />
          ) : (
            <div className="p-6 bg-slate-50 dark:bg-[#07080a] text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans min-h-[400px] whitespace-pre-wrap select-text">
              {letterContent}
              {loading && (
                <span className="inline-block w-2 h-3.5 ml-1 bg-indigo-500 animate-pulse align-middle" />
              )}
            </div>
          )}

          {/* Footer Metadata */}
          <div className="border-t border-slate-200 dark:border-slate-900 p-4 bg-white dark:bg-[#0a0b0f] flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            <span>Words: {letterContent.split(/\s+/).length}</span>
            <span>Character Count: {letterContent.length}</span>
          </div>
        </div>
      )}

      {/* Awaiting selection prompt */}
      {!loading && !letterContent && (
        <div className="border border-slate-200 dark:border-slate-900 rounded-3xl p-16 text-center bg-[#0a0c10]/40 flex flex-col items-center">
          <HelpCircle className="w-12 h-12 text-slate-650 mb-4" />
          <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">Awaiting workspace configuration</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[320px] mx-auto">
            Choose a resume and job application from the inputs above to run our high-converting letter builder.
          </p>
        </div>
      )}
    </div>
  );
}
