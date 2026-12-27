'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Search,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  TrendingUp,
  Award,
  ArrowRight,
  RefreshCw,
  Zap,
  Info
} from 'lucide-react';

import { Resume, JobApplication, ScanResult } from '@/types';

interface ATSScannerProps {
  resumes: Resume[];
  jobs: JobApplication[];
  initialJobId?: string | null;
  /** Pre-select a resume (e.g. one just sent from the CV Builder). */
  initialResumeId?: string | null;
  onNavigateToCoverLetter?: (job: JobApplication) => void;
  onNavigateToOptimizer?: (resumeId: string, jobDescription: string) => void;
  onJobsChange: (jobs: JobApplication[]) => void;
}

export default function ATSScanner({
  resumes,
  jobs,
  initialJobId,
  initialResumeId,
  onNavigateToCoverLetter,
  onNavigateToOptimizer,
  onJobsChange
}: ATSScannerProps) {
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<string[]>([]);
  const [scanStepIndex, setScanStepIndex] = useState(0);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [tempJobDesc, setTempJobDesc] = useState('');
  const [savingJobDesc, setSavingJobDesc] = useState(false);
  
  useEffect(() => {
    setTempJobDesc('');
  }, [selectedJobId]);

  const handleSaveAndScan = async () => {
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
      setTimeout(() => { handleScan(); }, 100);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to save job description.');
    } finally {
      setSavingJobDesc(false);
    }
  };

  useEffect(() => {
    if (initialResumeId && resumes.some((r) => r.id === initialResumeId)) {
      setSelectedResumeId(initialResumeId);
    }
  }, [initialResumeId, resumes]);

  // Handle initial job trigger from tracker
  useEffect(() => {
    if (initialJobId) {
      setSelectedJobId(initialJobId);
      // Auto-select first resume if available
      if (resumes.length > 0 && !selectedResumeId) {
        setSelectedResumeId(resumes[0].id);
      }
    }
  }, [initialJobId, resumes]);

  // Handle progress logs during scan simulation
  const progressSteps = [
    'Parsing resume text layout structure...',
    'Scraping job description core requirements...',
    'Extracting technical skill vectors & tech stack tags...',
    'Running semantic score comparison algorithm...',
    'Generating actionable optimization recommendations...'
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (scanning) {
      setScanProgress([]);
      setScanStepIndex(0);

      interval = setInterval(() => {
        setScanStepIndex(prev => {
          if (prev < progressSteps.length) {
            setScanProgress(logs => [...logs, progressSteps[prev]]);
            return prev + 1;
          } else {
            clearInterval(interval);
            return prev;
          }
        });
      }, 900);
    }
    return () => clearInterval(interval);
  }, [scanning]);

  // Fetch last scan result when selection changes
  useEffect(() => {
    if (selectedResumeId && selectedJobId) {
      fetchLatestScan();
    } else {
      setScanResult(null);
    }
  }, [selectedResumeId, selectedJobId]);

  const fetchLatestScan = async () => {
    try {
      const res = await fetch(
        `/api/scan?resumeId=${selectedResumeId}&jobId=${selectedJobId}`
      );
      if (!res.ok) return;
      const data = await res.json();
      setScanResult(data.scan as ScanResult | null);
    } catch (err) {
      console.error('Error fetching past scans:', err);
    }
  };

  const handleScan = async () => {
    if (!selectedResumeId || !selectedJobId) return;

    setScanning(true);
    setError(null);
    setScanResult(null);

    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId: selectedResumeId,
          jobApplicationId: selectedJobId
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || 'Failed to complete ATS scan.');
      }

      const result = await response.json();
      
      // Wait briefly if logs are still ticking, for cinematic UX!
      await new Promise(resolve => setTimeout(resolve, 800));

      setScanResult(result.scanResult);
      
      // GA4 Analytics tracking event trigger
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'scan_completed', {
          match_score: result.scanResult.match_score
        });
      }
      
      // Proactively update local jobs state to sync the score on other tabs
      const updatedJobs = jobs.map(j => 
        j.id === selectedJobId 
          ? { ...j, match_score: result.scanResult.match_score } 
          : j
      );
      onJobsChange(updatedJobs);

    } catch (err: unknown) {
      console.error(err);
      setError((err as Error).message || 'Scan request failed.');
    } finally {
      setScanning(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5', stroke: 'stroke-emerald-500' };
    if (score >= 50) return { text: 'text-yellow-400', border: 'border-yellow-500/20', bg: 'bg-yellow-500/5', stroke: 'stroke-yellow-500' };
    return { text: 'text-rose-400', border: 'border-rose-500/20', bg: 'bg-rose-500/5', stroke: 'stroke-rose-500' };
  };

  const targetJob = jobs.find(j => j.id === selectedJobId);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-400" /> DeepSeek ATS Scanner
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Select a parsed resume profile and match it against an application. DeepSeek calculates core alignments in real-time.
        </p>
      </div>

      {/* Cockpit Config Section */}
      <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="grid md:grid-cols-2 gap-6 items-end">
          {/* Resume Dropdown */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Select Resume
            </label>
            <select
              value={selectedResumeId}
              onChange={e => setSelectedResumeId(e.target.value)}
              disabled={scanning}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50"
            >
              <option value="">-- Choose Profile --</option>
              {resumes.map(r => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </div>

          {/* Job Dropdown */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
              Select Job Application
            </label>
            <select
              value={selectedJobId}
              onChange={e => setSelectedJobId(e.target.value)}
              disabled={scanning}
              className="w-full bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50"
            >
              <option value="">-- Choose Job --</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.job_title} at {j.company}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Scan Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 justify-between border-t border-slate-200 dark:border-slate-900 pt-6 mt-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Scanning consumes 1 credit. Free accounts get 10 free scans.</span>
          </div>

          {(!targetJob || targetJob.job_description) && (
            <button
              onClick={handleScan}
              disabled={scanning || !selectedResumeId || !selectedJobId}
              className="w-full sm:w-auto px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:pointer-events-none group"
            >
              {scanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Scanning Match...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" /> Run DeepScan <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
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
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400">Missing Job Description</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                To perform an ATS scan, we need the job description to analyze against. Paste it below to save it and run the scan.
              </p>
            </div>
          </div>
          <div>
            <textarea
              value={tempJobDesc}
              onChange={e => setTempJobDesc(e.target.value)}
              disabled={savingJobDesc || scanning}
              placeholder="Paste the job description or requirements here..."
              className="w-full min-h-[140px] bg-slate-50 dark:bg-[#08090d] border border-slate-200 dark:border-slate-850 focus:border-indigo-500 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 text-sm focus:outline-none transition-colors disabled:opacity-50 mt-1"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveAndScan}
              disabled={savingJobDesc || scanning || !tempJobDesc.trim() || !selectedResumeId}
              className="w-full sm:w-auto px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:pointer-events-none group"
            >
              {savingJobDesc ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Saving & Scanning...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" /> Save Description & Run Scan
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cinematic Scanner Loader */}
      {scanning && (
        <div className="bg-[#0f1115]/30 border border-slate-200 dark:border-slate-900 rounded-3xl p-12 flex flex-col items-center justify-center min-h-[340px] relative overflow-hidden animate-pulse">
          
          {/* Cybernetic Pulse Ring */}
          <div className="w-24 h-24 rounded-full border-4 border-indigo-200 dark:border-indigo-500/20 border-t-indigo-500 animate-spin flex items-center justify-center mb-8 relative shadow-lg shadow-indigo-500/10">
            <div className="w-16 h-16 rounded-full border border-violet-500/20 border-b-violet-500 animate-reverse-spin flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>
          </div>

          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4 animate-bounce">Scanning Resume Alignment</h3>

          {/* Terminal-like output */}
          <div className="w-full max-w-md bg-slate-50 dark:bg-[#07080a] border border-slate-200 dark:border-slate-850 rounded-xl p-4 font-mono text-[10px] text-indigo-300 space-y-2 h-36 overflow-y-auto">
            <p className="text-slate-500 dark:text-slate-400">{`[SYSTEM] Connecting to DeepSeek V3 API model...`}</p>
            {scanProgress.map((prog, idx) => (
              <p key={idx} className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{prog}</span>
              </p>
            ))}
            {scanStepIndex < progressSteps.length && (
              <p className="text-slate-600 dark:text-slate-400 animate-pulse flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                <span>{progressSteps[scanStepIndex]}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Detailed Analysis Report Panel */}
      {!scanning && scanResult && (
        <div className="space-y-6 animate-fade-in">
          {/* Overview Score Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Score circle */}
            <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">ATS Compatibility</span>
              
              {/* SVG Circular Progress */}
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-slate-850 stroke-current"
                    strokeWidth="8"
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                  />
                  <circle
                    className={`${getScoreColor(scanResult.match_score).stroke} stroke-current transition-all duration-1000 ease-out`}
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * scanResult.match_score) / 100}
                    strokeLinecap="round"
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-black text-slate-900 dark:text-white">{scanResult.match_score}%</span>
                  <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Score</span>
                </div>
              </div>

              <div className={`mt-5 px-3 py-1.5 rounded-full border text-[11px] font-bold ${getScoreColor(scanResult.match_score).bg} ${getScoreColor(scanResult.match_score).border} ${getScoreColor(scanResult.match_score).text}`}>
                {scanResult.match_score >= 80 ? 'High Compatibility' : scanResult.match_score >= 50 ? 'Moderate Fit' : 'Weak Alignment'}
              </div>
            </div>

            {/* Quick Summary list */}
            <div className="md:col-span-2 bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                  <Award className="w-5 h-5 text-indigo-400" /> Executive Scan Summary
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  This report summarizes parsing alignments using structured DeepSeek models. We recommend targeting a match score of **80%+** to maximize organic resume selection in modern platforms.
                </p>
                
                <div className="grid sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-900 pt-4 text-left">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Missing Skills</span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-350">{scanResult.missing_keywords.length} Identifiers</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Formatting Flags</span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-350">{scanResult.formatting_issues.length} Issues</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Date Scanned</span>
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-mono block mt-0.5">
                      {new Date(scanResult.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cover Letter & Optimizer Actions */}
              <div className="border-t border-slate-200 dark:border-slate-900 pt-4 mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-indigo-400" /> Leverage scan results to optimize or write letters.
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {onNavigateToOptimizer && targetJob && (
                    <button
                      onClick={() => onNavigateToOptimizer(selectedResumeId, targetJob.job_description || '')}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> AI Optimize Resume
                    </button>
                  )}
                  {onNavigateToCoverLetter && targetJob && (
                    <button
                      onClick={() => onNavigateToCoverLetter(targetJob)}
                      className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                    >
                      Draft Cover Letter <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Breakdown Section */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Missing Keywords list */}
            <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-indigo-400" /> Missing Core Keywords ({scanResult.missing_keywords.length})
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-450 leading-normal">
                These terms, tools, or methodologies are highlighted in the job description but are absent or poorly represented in your resume:
              </p>

              {scanResult.missing_keywords.length === 0 ? (
                <div className="flex items-center gap-2 bg-emerald-500/5 border border-emerald-500/10 text-emerald-400 p-3.5 rounded-xl text-xs">
                  <CheckCircle className="w-4 h-4" />
                  No missing keywords! Perfect keyword density detected.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-2">
                  {scanResult.missing_keywords.map((word, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                    >
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> {word}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Formatting issues list */}
            <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-indigo-400" /> Formatting Flags ({scanResult.formatting_issues.length})
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-450 leading-normal">
                Potential document structural issues that might cause reading errors in standard parser pipelines:
              </p>

              {scanResult.formatting_issues.length === 0 ? (
                <div className="flex items-center gap-2 bg-emerald-500/5 border border-emerald-500/10 text-emerald-400 p-3.5 rounded-xl text-xs">
                  <CheckCircle className="w-4 h-4" />
                  No structural format flags! Clean document outline layout.
                </div>
              ) : (
                <ul className="space-y-2 pt-2">
                  {scanResult.formatting_issues.map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-350">
                      <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Actionable Suggestions */}
          <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" /> Recommended Strategic Enhancements
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-450">
              Apply these prioritizing recommendations to optimize your compatibility score and stand out in the applicant pool:
            </p>

            <ul className="space-y-3 pt-2">
              {scanResult.suggestions.map((suggestion, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 bg-slate-50 dark:bg-[#08090d]/80 border border-slate-200 dark:border-slate-900 rounded-xl p-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed shadow-sm"
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* No selection prompt */}
      {!scanning && !scanResult && (
        <div className="border border-slate-200 dark:border-slate-900 rounded-3xl p-16 text-center bg-[#0a0c10]/40 flex flex-col items-center">
          <HelpCircle className="w-12 h-12 text-slate-650 mb-4" />
          <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">Awaiting scanner configuration</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[320px] mx-auto">
            Choose a parsed resume and a target job description in the dropdown fields above to launch the ATS scan.
          </p>
        </div>
      )}
    </div>
  );
}
