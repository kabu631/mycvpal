'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Sparkles,
  LayoutDashboard,
  FileText,
  Layers,
  Zap,
  BookOpen,
  LogOut,
  Plus,
  TrendingUp,
  FileCheck,
  Briefcase,
  Settings,
  Crown,
  Check,
  ArrowRight,
  Sun,
  Moon,
  Copy,
  Eye,
  EyeOff,
  Puzzle,
  FileCode,
  MessageSquare,
  Mail
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import ResumeUploader from './resume-uploader';
import JobTracker from './job-tracker';
import ATSScanner from './ats-scanner';
import CoverLetterWorkspace from './cover-letter-workspace';
import InterviewPrep from './interview-prep';
import AIOptimizer from './ai-optimizer';
import SalaryNegotiator from './salary-negotiator';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

import { Resume, JobApplication, UserProfile } from '@/types';

interface DashboardClientProps {
  initialResumes: Resume[];
  initialJobs: JobApplication[];
  profile: UserProfile;
  userId: string;
  isAdmin?: boolean;
}

type TabType = 'overview' | 'resumes' | 'tracker' | 'scanner' | 'optimizer' | 'cover-letter' | 'interview-prep' | 'salary-negotiator';

export default function DashboardClient({
  initialResumes,
  initialJobs,
  profile,
  userId,
  isAdmin = false
}: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [resumes, setResumes] = useState<Resume[]>(initialResumes);
  const [jobs, setJobs] = useState<JobApplication[]>(initialJobs);
  const [selectedScanJobId, setSelectedScanJobId] = useState<string | null>(null);
  const [targetCoverLetterJob, setTargetCoverLetterJob] = useState<JobApplication | null>(null);
  
  const [selectedOptimizeResumeId, setSelectedOptimizeResumeId] = useState<string>('');
  const [selectedOptimizeJobDesc, setSelectedOptimizeJobDesc] = useState<string>('');

  const handleTriggerOptimizer = (resumeId: string, jobDescription: string) => {
    setSelectedOptimizeResumeId(resumeId);
    setSelectedOptimizeJobDesc(jobDescription);
    setActiveTab('optimizer');
  };

  // Chrome Extension Token states
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [revealToken, setRevealToken] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);

  useEffect(() => {
    async function fetchToken() {
      try {
        const res = await fetch('/api/auth/token');
        if (res.ok) {
          const { token } = await res.json();
          setAccessToken(token);
        }
      } catch (err) {
        console.error('Failed to retrieve session JWT:', err);
      }
    }
    fetchToken();
  }, []);

  // Theme states
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Read ?tab= from URL and activate that tab on mount
  useEffect(() => {
    const tab = searchParams.get('tab') as TabType | null;
    if (tab && ['overview', 'resumes', 'tracker', 'scanner', 'optimizer', 'cover-letter', 'interview-prep', 'salary-negotiator'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('mycvfriend_theme') as 'light' | 'dark';
      if (savedTheme) {
        setTheme(savedTheme);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('mycvfriend_theme', nextTheme);
    } catch (e) {
      console.error(e);
    }
    if (nextTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut({ callbackUrl: '/login' });
    } catch (e) {
      console.error('Logout failed:', e);
    }
  };

  const copyTokenToClipboard = () => {
    if (!accessToken) return;
    navigator.clipboard.writeText(accessToken);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  // Sync scan actions from the tracker
  const handleTriggerScan = (jobId: string) => {
    setSelectedScanJobId(jobId);
    setActiveTab('scanner');
  };

  // Sync cover letter actions from scanner
  const handleTriggerCoverLetter = (job: JobApplication) => {
    setTargetCoverLetterJob(job);
    setActiveTab('cover-letter');
  };

  // Calculate statistics
  const totalResumes = resumes.length;
  const totalJobs = jobs.length;
  const scoredJobs = jobs.filter(j => j.match_score !== undefined && j.match_score !== null);
  const averageMatch = scoredJobs.length > 0 
    ? Math.round(scoredJobs.reduce((acc, curr) => acc + (curr.match_score || 0), 0) / scoredJobs.length)
    : 0;

  const pipelineData = [
    { name: 'Saved', count: jobs.filter(j => j.status === 'saved').length },
    { name: 'Applied', count: jobs.filter(j => j.status === 'applied').length },
    { name: 'Interviewing', count: jobs.filter(j => j.status === 'phone_screen' || j.status === 'interview').length },
    { name: 'Offers', count: jobs.filter(j => j.status === 'offer' || j.status === 'accepted').length },
    { name: 'Rejected', count: jobs.filter(j => j.status === 'rejected').length },
  ];

  const upcomingInterviews = jobs.filter(j => {
    if (!j.interview_date) return false;
    const date = new Date(j.interview_date);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  }).sort((a, b) => new Date(a.interview_date!).getTime() - new Date(b.interview_date!).getTime());

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07080a] text-slate-900 dark:text-slate-100 font-sans flex relative overflow-hidden">
      {/* Dynamic gradients */}

      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-200 dark:border-slate-900 bg-white/80 dark:bg-[#0a0c10]/80 backdrop-blur-md hidden md:flex flex-col justify-between p-6 shrink-0 relative z-20">
        <div className="space-y-8">
          {/* Logo */}
          <div className="flex items-center">
            <Image src="/mycvfriend-logo-v4.png" alt="myCVpal Logo" width={240} height={80} className="object-contain h-10 md:h-12 w-auto mix-blend-multiply dark:mix-blend-normal dark:invert" priority />
          </div>

          {/* Nav Items */}
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Overview
            </button>

            <button
              onClick={() => setActiveTab('resumes')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'resumes'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <FileText className="w-4 h-4" /> My Resumes
            </button>

            <button
              onClick={() => setActiveTab('tracker')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'tracker'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <Layers className="w-4 h-4" /> Job Tracker
            </button>

            <button
              onClick={() => setActiveTab('scanner')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'scanner'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <Zap className="w-4 h-4" /> ATS Scanner
            </button>

            <button
              onClick={() => setActiveTab('optimizer')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'optimizer'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <Sparkles className="w-4 h-4" /> AI Optimizer
            </button>

            <button
              onClick={() => setActiveTab('cover-letter')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'cover-letter'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <BookOpen className="w-4 h-4" /> Cover Letter
            </button>

            <button
              onClick={() => setActiveTab('interview-prep')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'interview-prep'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <MessageSquare className="w-4 h-4" /> Interview Prep
            </button>

            <button
              onClick={() => setActiveTab('salary-negotiator')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'salary-negotiator'
                  ? 'bg-ink-900 text-white'
                  : 'text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
              }`}
            >
              <Mail className="w-4 h-4" /> Salary Negotiator
            </button>

            <Link
              href="/dashboard/builder"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60"
            >
              <FileCode className="w-4 h-4" /> CV Builder
            </Link>

            <Link
              href="/dashboard/settings/billing"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60"
            >
              <Settings className="w-4 h-4" /> Settings & Billing
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all text-rose-500 hover:text-white hover:bg-rose-500 bg-rose-500/10 border border-rose-500/20 shadow-lg shadow-rose-500/5"
              >
                <Crown className="w-4 h-4 text-rose-500" /> Admin Panel 👑
              </Link>
            )}

            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-slate-600 dark:text-slate-450 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
              <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
          </nav>
        </div>

        {/* Footer info (Signout & Credit indicators) */}
        <div className="space-y-5">
          {/* Credit limit visual */}
          <div className="bg-white dark:bg-[#0f1115] border border-slate-200 dark:border-slate-900 rounded-xl p-4">
            {isAdmin ? (
              <div className="text-center space-y-1">
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Admin Privileges</span>
                <span className="text-[9px] text-slate-500 dark:text-slate-400 block">Unlimited access granted</span>
              </div>
            ) : profile.plan === 'pro' || profile.plan === 'team' ? (
              <div className="text-center space-y-1">
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Pro Member</span>
                <span className="text-[9px] text-slate-500 dark:text-slate-400 block">Unlimited access granted</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 font-semibold mb-1.5 uppercase">
                  <span>Scans Used</span>
                  <span className="text-indigo-400 font-bold">{profile.scans_used} / {profile.scans_limit}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-[#161a22] rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${(profile.scans_used / profile.scans_limit) * 100}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-500 dark:text-slate-400 block mt-2">
                  Free plan account credits
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-slate-200 dark:border-slate-900 pt-4">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
              {profile.full_name ? profile.full_name[0].toUpperCase() : 'U'}
            </div>
            <div className="truncate max-w-[110px] w-full">
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{profile.full_name || 'Candidate'}</span>
              <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">{profile.email}</span>
            </div>
            <button
              onClick={handleSignOut}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-900 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="flex-1 flex flex-col min-h-screen relative z-10 overflow-y-auto">
        {/* Mobile Top Navigation */}
        <header className="flex md:hidden items-center justify-between border-b border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-white/90 dark:bg-[#07080a]/90 backdrop-blur-md px-6 py-4 sticky top-0 z-30">
          <div className="flex items-center">
            <Image src="/mycvfriend-logo-v4.png" alt="myCVpal Logo" width={180} height={60} className="object-contain h-8 w-auto mix-blend-multiply dark:mix-blend-normal dark:invert" />
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={activeTab}
              onChange={e => {
                const val = e.target.value;
                if (val === 'builder') {
                  router.push('/dashboard/builder');
                } else if (val === 'admin') {
                  router.push('/admin');
                } else {
                  setActiveTab(val as TabType);
                }
              }}
              className="bg-white dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="overview">Overview</option>
              <option value="resumes">Resumes</option>
              <option value="tracker">Tracker</option>
              <option value="scanner">ATS Scan</option>
              <option value="optimizer">AI Optimizer</option>
              <option value="cover-letter">Cover Letter</option>
              <option value="interview-prep">Interview Prep</option>
              <option value="salary-negotiator">Salary Negotiator</option>
              <option value="builder">CV Builder</option>
              {isAdmin && <option value="admin">Admin Panel 👑</option>}
            </select>

            <button
              onClick={toggleTheme}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-900 rounded-lg mr-1 flex items-center justify-center"
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-400" />}
            </button>

            <button
              onClick={handleSignOut}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-900 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Dashboard Panels Scroll */}
        <div className="max-w-6xl w-full mx-auto px-6 md:px-12 py-10 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Candidate Command Center</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Optimize your job applications. Here is an overview of your master credentials and parsed analytics.
                </p>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Total Resumes</span>
                    <FileText className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{totalResumes}</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Active upload files</span>
                </div>

                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Applications</span>
                    <Briefcase className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{totalJobs}</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Logged target jobs</span>
                </div>

                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Average ATS score</span>
                    <TrendingUp className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{averageMatch}%</div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Across analyzed scans</span>
                </div>

                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">AI Scan Credits</span>
                    <Zap className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {isAdmin || profile.plan === 'pro' || profile.plan === 'team' ? '∞' : profile.scans_limit - profile.scans_used}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    {isAdmin ? 'Admin account' : profile.plan !== 'free' ? 'Unlimited plan' : 'Scans remaining'}
                  </span>
                </div>
              </div>

              {/* Main Command panels splits */}
              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                  {/* Quick Actions Grid */}
                  <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Quick Optimization Workflow</h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <button
                        onClick={() => setActiveTab('resumes')}
                        className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-[#07080a]/50 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:border-slate-700/60 rounded-xl text-left transition-all"
                      >
                        <FileCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="block text-sm font-bold text-slate-800 dark:text-slate-200">1. Upload Resume</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">Upload PDF/DOCX to parse text profiles.</span>
                        </div>
                      </button>

                      <button
                        onClick={() => setActiveTab('tracker')}
                        className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-[#07080a]/50 hover:bg-slate-200 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:border-slate-700/60 rounded-xl text-left transition-all"
                      >
                        <Plus className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="block text-sm font-bold text-slate-800 dark:text-slate-200">2. Log Target Job</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">Enter target posting details & parameters.</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Active Job tracker quick status snapshot */}
                  <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Application Pipeline</h3>
                    
                    {jobs.length === 0 ? (
                      <div className="border border-dashed border-slate-200 dark:border-slate-900 rounded-xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        No active jobs logged. Go to the Job Tracker tab to add one!
                      </div>
                    ) : (
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={pipelineData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.2} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                            <RechartsTooltip cursor={{ fill: 'transparent' }} contentStyle={{ backgroundColor: '#0f1115', border: '1px solid #1e293b', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }} />
                            <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={24} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {/* Upcoming Interviews & Resume Vault */}
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400" /> Upcoming Interviews
                      </h3>
                      {upcomingInterviews.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">No interviews scheduled in the next 7 days.</p>
                      ) : (
                        <div className="space-y-3">
                          {upcomingInterviews.map(job => (
                            <div key={job.id} className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                              <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300">{job.job_title}</h4>
                              <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1">{job.company}</p>
                              <div className="mt-2 text-[10px] font-mono bg-white dark:bg-[#0a0c10] px-2 py-1 rounded inline-block text-emerald-600 dark:text-emerald-400">
                                {new Date(job.interview_date!).toLocaleDateString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-400" /> Recent Resumes
                      </h3>
                      {resumes.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">No resumes uploaded yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {resumes.slice(0, 3).map(res => (
                            <div key={res.id} className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors group cursor-pointer" onClick={() => setActiveTab('resumes')}>
                              <div className="flex items-center gap-2 overflow-hidden">
                                <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                                <span className="text-xs text-slate-700 dark:text-slate-300 truncate">{res.title}</span>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sidebar details */}
                <div className="space-y-6">
                  {/* Profile info Card */}
                  <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Credentials Check</h3>
                    <div className="space-y-3 text-xs">
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Candidate</span>
                        <span className="font-bold text-slate-700 dark:text-slate-350">{profile.full_name || 'Awaiting Sync'}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Email</span>
                        <span className="text-slate-600 dark:text-slate-400 block truncate">{profile.email}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Tier Plan</span>
                        <span className="text-slate-600 dark:text-slate-400 uppercase font-mono font-semibold block">
                          {isAdmin ? 'ADMINISTRATOR' : `${profile.plan} Access`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Chrome Clipper Sync Card */}
                  <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-ink-900 flex items-center justify-center">
                        <Puzzle className="w-4.5 h-4.5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Chrome Extension Sync</h3>
                        <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest">Job Clipper</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      Clip vacancies from **LinkedIn**, **Indeed**, or **Glassdoor** straight to your job pipeline board.
                    </p>

                    <div className="space-y-1.5 pt-1">
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Access JWT Token</span>
                      {accessToken ? (
                        <div className="flex gap-2">
                          <div className="flex-1 bg-slate-50 dark:bg-[#07080a] border border-slate-200 dark:border-slate-900 rounded-xl px-3 py-2 flex items-center justify-between min-w-0">
                            <span className="font-mono text-[10px] truncate text-slate-700 dark:text-slate-450 mr-2">
                              {revealToken ? accessToken : '••••••••••••••••••••••••••••••••'}
                            </span>
                            <button
                              onClick={() => setRevealToken(!revealToken)}
                              className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                              title={revealToken ? 'Hide Token' : 'Reveal Token'}
                            >
                              {revealToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          
                          <button
                            onClick={copyTokenToClipboard}
                            className={`px-3 border rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              tokenCopied 
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' 
                                : 'bg-slate-50 dark:bg-[#07080a] border-slate-200 dark:border-slate-900 text-slate-500 hover:text-indigo-500 hover:border-indigo-500/30'
                            }`}
                            title="Copy Token"
                          >
                            {tokenCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 italic">
                          Loading secure authentication JWT...
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-900/60">
                      <a 
                        href="chrome://extensions/" 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                      >
                        Install Clipper locally &rarr;
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'resumes' && (
            <ResumeUploader
              resumes={resumes}
              onResumesChange={setResumes}
              userId={userId}
            />
          )}

          {activeTab === 'tracker' && (
            <JobTracker
              jobs={jobs}
              onJobsChange={setJobs}
              userId={userId}
              onNavigateToScan={handleTriggerScan}
            />
          )}

          {activeTab === 'scanner' && (
            <ATSScanner
              resumes={resumes}
              jobs={jobs}
              initialJobId={selectedScanJobId}
              initialResumeId={searchParams.get('resume')}
              onNavigateToCoverLetter={handleTriggerCoverLetter}
              onNavigateToOptimizer={handleTriggerOptimizer}
              onJobsChange={setJobs}
            />
          )}

          {activeTab === 'optimizer' && (
            <AIOptimizer
              resumes={resumes}
              initialResumeId={selectedOptimizeResumeId}
              initialJobDescription={selectedOptimizeJobDesc}
            />
          )}

          {activeTab === 'salary-negotiator' && (
            <SalaryNegotiator />
          )}

          {activeTab === 'cover-letter' && (
            profile.plan === 'pro' || profile.plan === 'team' || isAdmin ? (
              <CoverLetterWorkspace
                resumes={resumes}
                jobs={jobs}
                userId={userId}
                initialJob={targetCoverLetterJob}
                onJobsChange={setJobs}
              />
            ) : (
              <div className="max-w-xl mx-auto py-12 px-6 bg-white dark:bg-[#0f1115] border border-indigo-200 dark:border-indigo-500/20 rounded-3xl p-8 text-center space-y-6 relative overflow-hidden shadow-2xl animate-fade-in">
                
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-400 mx-auto animate-pulse">
                  <Crown className="w-7 h-7 fill-indigo-400/10" />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-200 dark:border-indigo-500/20">
                    Pro feature required
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white pt-2">AI Cover Letter Workspace</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Instantly draft highly tailored, high-converting cover letters matching your resume with the target job description using our DeepSeek LLM system.
                  </p>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-900/60 pt-4 max-w-xs mx-auto space-y-2.5 text-xs text-slate-700 dark:text-slate-350 text-left">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Persuasive hooks (no "I am writing to apply")</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Auto-inferences company credentials</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Select from Professional / Enthusiastic tones</span>
                  </div>
                </div>

                <div className="pt-4">
                  <Link
                    href="/dashboard/settings/billing"
                    className="inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs transition-all duration-300 shadow-md active:scale-[0.98] group"
                  >
                    <span>Upgrade to Pro Plan</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            )
          )}

          {activeTab === 'interview-prep' && (
            profile.plan === 'pro' || profile.plan === 'team' || isAdmin ? (
              <InterviewPrep
                resumes={resumes}
                jobs={jobs}
                userId={userId}
                initialJob={targetCoverLetterJob}
              />
            ) : (
              <div className="max-w-xl mx-auto py-12 px-6 bg-white dark:bg-[#0f1115] border border-indigo-200 dark:border-indigo-500/20 rounded-3xl p-8 text-center space-y-6 relative overflow-hidden shadow-2xl animate-fade-in">
                
                <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center text-violet-400 mx-auto animate-pulse">
                  <Crown className="w-7 h-7 fill-violet-400/10" />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest bg-violet-50 dark:bg-violet-500/10 px-2.5 py-1 rounded-full border border-violet-200 dark:border-violet-500/20">
                    Pro feature required
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white pt-2">AI Interview Preparation</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Generate tailored behavioral questions, technical deep-dives, and an elevator pitch based on your resume and the target job description.
                  </p>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-900/60 pt-4 max-w-xs mx-auto space-y-2.5 text-xs text-slate-700 dark:text-slate-350 text-left">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 shrink-0" />
                    <span>6 STAR-method behavioral questions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 shrink-0" />
                    <span>Role-specific technical questions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-violet-400 shrink-0" />
                    <span>Tailored 30-second elevator pitch</span>
                  </div>
                </div>

                <div className="pt-4">
                  <Link
                    href="/dashboard/settings/billing"
                    className="inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs transition-all duration-300 shadow-md active:scale-[0.98] group"
                  >
                    <span>Upgrade to Pro Plan</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
