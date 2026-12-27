'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, Zap, FileCheck, Crown, ShieldAlert, Sparkles, ArrowLeft,
  Calendar, PieChart, TrendingUp, Search, Ban, CheckCircle2,
  RefreshCw, BarChart3, Flag, DollarSign, ScrollText, Settings,
  ChevronDown, AlertTriangle, Eye, Mail, XCircle, ToggleLeft,
  ToggleRight, ClipboardList, UserCog, LogOut, FileText, Plus, Pencil, Trash2, X, EyeOff, Save,
  Sun, Moon, Wallet
} from 'lucide-react';
import PaymentsTab from '@/components/admin/PaymentsTab';
import { formatMoney, formatNpr } from '@/lib/money';
import Image from 'next/image';
import Link from 'next/link';

type AdminTab = 'overview' | 'users' | 'analytics' | 'feature-flags' | 'revenue' | 'payments' | 'audit' | 'blog' | 'pages';

interface BlogPost {
  slug: string;
  title: string;
  description: string;
  author: string;
  readTime: string;
  publishedDate: string;
  content: string;
}

interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  plan: string;
  scans_used: number;
  scans_limit: number;
  created_at: string;
  is_admin?: boolean;
  pass_until?: string | null;
}

interface AuditLog {
  id: string;
  action: string;
  target_email: string;
  admin_email: string;
  details: string;
  created_at: string;
}

interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

const DEFAULT_FLAGS: FeatureFlag[] = [
  { key: 'latex_builder', label: 'LaTeX Resume Builder', description: 'Enable AltaCV LaTeX PDF generation for Pro users', enabled: true },
  { key: 'cover_letter_ai', label: 'AI Cover Letter Generator', description: 'DeepSeek-powered cover letter workspace', enabled: true },
  { key: 'ats_scanner', label: 'ATS Deep Scanner', description: 'AI resume-to-job matching engine', enabled: true },
  { key: 'job_tracker', label: 'Job Application Tracker', description: 'Kanban pipeline for job applications', enabled: true },
  { key: 'new_pricing_page', label: 'New Pricing Page', description: 'Experimental v2 pricing layout (beta)', enabled: false },
  { key: 'interview_prep', label: 'Interview Prep Tool', description: 'AI Q&A interview practice (coming soon)', enabled: false },
];

export default function AdminPanelClient({
  initialProfiles,
  stats,
  adminEmail,
}: {
  initialProfiles: Profile[];
  stats: {
    totalUsers: number;
    savedCvs: number;
    totalUploaded: number;
    scansToday: number;
    scansThisWeek: number;
    scansThisMonth: number;
    freeCount: number;
    /** Users with a card subscription (stored plan pro/team). */
    subscriberCount: number;
    /** Users whose Pro comes only from a Khalti/eSewa/manual pass. */
    passCount: number;
    cardPricePerMonth: number | null;
    cardCurrency: string;
    estimatedCardMRR: number | null;
    nprRevenue30: number;
    nprEnabled: boolean;
  };
  adminEmail: string;
}) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('mycvfriend_theme') as 'light' | 'dark';
      if (savedTheme) {
        setTheme(savedTheme);
        if (savedTheme === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          document.documentElement.classList.add('dark');
        }
      }
    } catch {}
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('mycvfriend_theme', nextTheme);
    } catch {}
    if (nextTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlan, setFilterPlan] = useState('all');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [flags, setFlags] = useState<FeatureFlag[]>(() => {
    try {
      const saved = localStorage.getItem('mycvfriend_feature_flags');
      return saved ? JSON.parse(saved) : DEFAULT_FLAGS;
    } catch { return DEFAULT_FLAGS; }
  });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Blog CMS state
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [blogLoading, setBlogLoading] = useState(false);
  const [editPost, setEditPost] = useState<BlogPost | null>(null);
  const [showBlogForm, setShowBlogForm] = useState(false);
  const [blogForm, setBlogForm] = useState<BlogPost>({
    slug: '', title: '', description: '', author: 'myCVpal Team',
    readTime: '5 min read', publishedDate: new Date().toISOString().split('T')[0], content: '',
  });

  // Legal Pages CMS state
  const [legalPages, setLegalPages] = useState<Record<string, string>>({ privacy: '', terms: '', refund: '' });
  const [selectedPageKey, setSelectedPageKey] = useState<'privacy' | 'terms' | 'refund'>('privacy');
  const [pageContent, setPageContent] = useState('');
  const [pagesLoading, setPagesLoading] = useState(false);

  const showNotification = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  }, []);

  const loadPages = useCallback(async () => {
    setPagesLoading(true);
    try {
      const res = await fetch('/api/admin/pages');
      const data = await res.json();
      if (res.ok && data.pages) {
        setLegalPages(data.pages);
      }
    } catch {
      showNotification('Failed to load legal pages', 'error');
    } finally {
      setPagesLoading(false);
    }
  }, [showNotification]);

  const handlePageSave = async () => {
    setActionLoading('page_save');
    try {
      const res = await fetch('/api/admin/pages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageKey: selectedPageKey, content: pageContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save page');
      showNotification('Legal page updated successfully!');
      setLegalPages(prev => ({ ...prev, [selectedPageKey]: pageContent }));
      logAuditAction('EDIT_LEGAL_PAGE', 'system', `Updated ${selectedPageKey} policy page`);
    } catch (e: any) {
      showNotification(e.message, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    if (activeTab === 'pages') loadPages();
  }, [activeTab, loadPages]);

  // Sync content when selectedPageKey switches
  useEffect(() => {
    setPageContent(legalPages[selectedPageKey] || '');
  }, [selectedPageKey, legalPages]);

  const logAuditAction = useCallback((action: string, targetEmail: string, details: string) => {
    const newLog: AuditLog = {
      id: Date.now().toString(),
      action,
      target_email: targetEmail,
      admin_email: adminEmail,
      details,
      created_at: new Date().toISOString(),
    };
    setAuditLogs(prev => [newLog, ...prev].slice(0, 100));
  }, [adminEmail]);

  const handleChangePlan = async (userId: string, email: string, newPlan: string) => {
    setActionLoading(userId + '_plan');
    try {
      const res = await fetch('/api/admin/update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, updates: { plan: newPlan } }),
      });
      if (!res.ok) throw new Error('Failed to update plan');
      setProfiles(prev => prev.map(p => p.user_id === userId ? { ...p, plan: newPlan } : p));
      logAuditAction('CHANGE_PLAN', email, `Plan changed to ${newPlan}`);
      showNotification(`Plan updated to ${newPlan} for ${email}`);
    } catch (e) {
      showNotification('Failed to update plan', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResetScans = async (userId: string, email: string) => {
    setActionLoading(userId + '_scans');
    try {
      const res = await fetch('/api/admin/update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, updates: { scans_used: 0 } }),
      });
      if (!res.ok) throw new Error('Failed to reset scans');
      setProfiles(prev => prev.map(p => p.user_id === userId ? { ...p, scans_used: 0 } : p));
      logAuditAction('RESET_SCANS', email, 'Scan credits reset to 0');
      showNotification(`Scan credits reset for ${email}`);
    } catch (e) {
      showNotification('Failed to reset scans', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const toggleFlag = (key: string) => {
    const updated = flags.map(f => f.key === key ? { ...f, enabled: !f.enabled } : f);
    setFlags(updated);
    try { localStorage.setItem('mycvfriend_feature_flags', JSON.stringify(updated)); } catch {}
    const flag = flags.find(f => f.key === key);
    logAuditAction('TOGGLE_FEATURE', 'system', `${flag?.label} → ${!flag?.enabled ? 'ENABLED' : 'DISABLED'}`);
    showNotification(`${flag?.label} ${!flag?.enabled ? 'enabled' : 'disabled'}`);
  };

  const filteredProfiles = profiles.filter(p => {
    const matchesSearch = !searchQuery ||
      p.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = filterPlan === 'all'
      || (filterPlan === 'pass' ? !!p.pass_until : filterPlan === 'free' ? p.plan === 'free' && !p.pass_until : p.plan === filterPlan);
    return matchesSearch && matchesPlan;
  });

  // Blog CMS helpers
  const loadPosts = useCallback(async () => {
    setBlogLoading(true);
    try {
      const res = await fetch('/api/admin/blog');
      const data = await res.json();
      // Parse each .mdx file's frontmatter
      const parsed: BlogPost[] = (data.posts || []).map((p: { filename: string; content: string }) => {
        const lines = p.content.split('\n');
        const fm: Record<string, string> = {};
        let inFm = false;
        let contentStart = 0;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].trim() === '---') {
            if (!inFm) { inFm = true; continue; }
            else { contentStart = i + 1; break; }
          }
          if (inFm) {
            const [k, ...v] = lines[i].split(':');
            if (k) fm[k.trim()] = v.join(':').trim().replace(/^'|'$/g, '');
          }
        }
        return {
          slug: fm.slug || p.filename.replace('.mdx', ''),
          title: fm.title || '',
          description: fm.description || '',
          author: fm.author || '',
          readTime: fm.readTime || '',
          publishedDate: fm.publishedDate || '',
          content: lines.slice(contentStart).join('\n').trim(),
        };
      });
      setPosts(parsed);
    } catch { showNotification('Failed to load blog posts', 'error'); }
    finally { setBlogLoading(false); }
  }, []);

  const handleBlogSave = async () => {
    setActionLoading('blog_save');
    try {
      const method = editPost ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/blog', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blogForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save post');
      showNotification(editPost ? 'Post updated!' : 'Post created!');
      setShowBlogForm(false);
      setEditPost(null);
      setBlogForm({ slug: '', title: '', description: '', author: 'myCVpal Team', readTime: '5 min read', publishedDate: new Date().toISOString().split('T')[0], content: '' });
      loadPosts();
    } catch (e: any) { showNotification(e.message, 'error'); }
    finally { setActionLoading(null); }
  };

  const handleBlogDelete = async (slug: string) => {
    if (!confirm(`Delete post "${slug}"? This cannot be undone.`)) return;
    setActionLoading('blog_delete_' + slug);
    try {
      const res = await fetch('/api/admin/blog', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete post');
      showNotification('Post deleted');
      loadPosts();
    } catch (e: any) { showNotification(e.message, 'error'); }
    finally { setActionLoading(null); }
  };

  useEffect(() => {
    if (activeTab === 'blog') loadPosts();
  }, [activeTab, loadPosts]);

  const navItems: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'feature-flags', label: 'Feature Flags', icon: Flag },
    { id: 'revenue', label: 'Revenue', icon: DollarSign },
    { id: 'payments', label: 'NPR Payments', icon: Wallet },
    { id: 'blog', label: 'Blog CMS', icon: FileText },
    { id: 'pages', label: 'Legal Pages', icon: ClipboardList },
    { id: 'audit', label: 'Audit Log', icon: ScrollText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07080a] text-slate-900 dark:text-slate-100 font-sans flex">
      {/* Sidebar */}
      <aside className="w-60 border-r border-slate-200 dark:border-slate-900 bg-white/80 dark:bg-[#0a0c10]/90 backdrop-blur hidden md:flex flex-col justify-between p-5 shrink-0">
        <div className="space-y-6">
          <div className="flex flex-col gap-1 pb-4 border-b border-slate-200 dark:border-slate-900">
            <div className="flex items-center">
              <Image src="/mycvfriend-logo-v4.png" alt="myCVpal Logo" width={240} height={80} className="object-contain h-10 w-auto mix-blend-multiply dark:mix-blend-normal dark:invert" priority />
            </div>
            <span className="text-[9px] text-rose-500 font-bold uppercase tracking-widest pl-1">Admin Panel</span>
          </div>

          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === item.id
                      ? 'bg-ink-900 text-white'
                      : 'text-slate-650 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-200 dark:border-slate-900 pt-4">
          <div className="text-[10px] text-slate-500 truncate font-mono">{adminEmail}</div>
          
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-2 px-3 py-2 border border-slate-205 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
            <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
          </button>

          <Link
            href="/dashboard"
            className="w-full flex items-center gap-2 px-3 py-2 border border-slate-205 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Notification Toast */}
        {notification && (
          <div className={`fixed top-4 right-4 z-[9999] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xl animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
              : 'bg-red-500/20 border border-red-500/30 text-red-400'
          }`}>
            {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {notification.msg}
          </div>
        )}        <div className="p-8 max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 dark:border-slate-900 pb-6 gap-4">
            <div className="flex-1">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                {navItems.find(n => n.id === activeTab)?.label || 'Admin Panel'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">Secure administrator control center</p>
            </div>

            {/* Mobile / Narrow Screen Tab Switcher */}
            <div className="flex items-center gap-2.5 md:hidden bg-white/90 dark:bg-[#0a0c10]/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 self-start">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider font-mono">View:</span>
              <select
                value={activeTab}
                onChange={e => setActiveTab(e.target.value as AdminTab)}
                className="bg-transparent border-0 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer pr-1"
              >
                {navItems.map(item => (
                  <option key={item.id} value={item.id} className="bg-white dark:bg-[#0f1115] text-slate-700 dark:text-slate-200">
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono uppercase tracking-wider self-start sm:self-center shrink-0">
              Staff Access
            </span>
          </header>

          {/* ═══ OVERVIEW TAB ═══ */}
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-fade-in">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: stats.totalUsers, icon: Users, sub: 'Registered profiles', color: 'text-indigo-400' },
                  { label: 'CVs', value: (stats.savedCvs || 0) + (stats.totalUploaded || 0), icon: FileCheck, sub: `${stats.savedCvs} saved in builder · ${stats.totalUploaded} uploaded`, color: 'text-violet-400' },
                  { label: 'ATS Scans Today', value: stats.scansToday, icon: Zap, sub: `${stats.scansThisWeek} this week`, color: 'text-yellow-400' },
                  { label: 'Pro Users', value: stats.subscriberCount + stats.passCount, icon: Crown, sub: `${stats.subscriberCount} card subscription · ${stats.passCount} NPR pass`, color: 'text-emerald-400' },
                ].map(card => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">{card.label}</span>
                        <Icon className={`w-4 h-4 ${card.color}`} />
                      </div>
                      <div className="text-3xl font-black text-slate-900 dark:text-white">{card.value || 0}</div>
                      <span className="text-[9px] text-slate-500 dark:text-slate-400 block">{card.sub}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {/* Plan Distribution */}
                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-indigo-400" /> Plan Distribution
                  </h3>
                  {[
                    { label: 'Free', count: stats.freeCount, color: 'bg-slate-400 dark:bg-slate-500' },
                    { label: 'Pro (card)', count: stats.subscriberCount, color: 'bg-indigo-500' },
                    { label: 'Pro (NPR pass)', count: stats.passCount, color: 'bg-emerald-500' },
                  ].map(tier => (
                    <div key={tier.label} className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                        <span>{tier.label}</span>
                        <span>{tier.count} ({Math.round(stats.totalUsers ? (tier.count / stats.totalUsers) * 100 : 0)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-[#161a22] h-1.5 rounded-full overflow-hidden">
                        <div className={`${tier.color} h-full rounded-full`} style={{ width: `${stats.totalUsers ? (tier.count / stats.totalUsers) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Revenue */}
                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" /> Revenue
                  </h3>
                  <div>
                    <div className="text-3xl font-black text-slate-900 dark:text-white">
                      {stats.estimatedCardMRR != null ? formatMoney(stats.estimatedCardMRR, stats.cardCurrency) : '—'}
                      <span className="text-xs font-semibold text-slate-500"> /mo</span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {stats.estimatedCardMRR != null
                        ? `Card subscriptions: ${stats.subscriberCount} × ${formatMoney(stats.cardPricePerMonth || 0, stats.cardCurrency)} (estimate)`
                        : 'Card payments (Stripe) are not set up'}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 dark:border-emerald-500/25 rounded-xl">
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {stats.nprEnabled || stats.nprRevenue30 > 0
                        ? `Khalti/eSewa, last 30 days: ${formatNpr(stats.nprRevenue30)}`
                        : 'Khalti/eSewa payments are not set up'}
                    </span>
                  </div>
                </div>

                {/* Scan velocity */}
                <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-400" /> ATS Scan Velocity
                  </h3>
                  {[
                    { label: 'Today', value: stats.scansToday },
                    { label: 'This Week', value: stats.scansThisWeek },
                    { label: 'This Month', value: stats.scansThisMonth },
                  ].map(item => (
                    <div key={item.label} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-900 pb-2 last:border-0 last:pb-0">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">{item.label}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{item.value || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ═══ USER MANAGEMENT TAB ═══ */}
          {activeTab === 'users' && (
            <div className="space-y-6 animate-fade-in">
              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-[#0f1115] border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
                <select
                  value={filterPlan}
                  onChange={e => setFilterPlan(e.target.value)}
                  className="bg-[#0f1115] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Plans</option>
                  <option value="free">Free</option>
                  <option value="pro">Pro (card)</option>
                  <option value="pass">Pro (NPR pass)</option>
                </select>
                <div className="text-xs text-slate-500 flex items-center px-3">
                  {filteredProfiles.length} users
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-900 bg-[#08090d] text-slate-500 uppercase tracking-wider font-mono text-[9px]">
                        <th className="p-4 text-left font-bold">User</th>
                        <th className="p-4 text-left font-bold">Plan</th>
                        <th className="p-4 text-left font-bold">Scans</th>
                        <th className="p-4 text-left font-bold">Joined</th>
                        <th className="p-4 text-left font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {filteredProfiles.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">No users found</td>
                        </tr>
                      ) : filteredProfiles.map(profile => {
                        const isUserAdmin = !!profile.is_admin || profile.email === adminEmail;
                        return (
                          <tr key={profile.id} className="hover:bg-slate-900/20 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
                                  {(profile.full_name || profile.email || 'U')[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-200 truncate max-w-[160px]">{profile.full_name || 'No Name'}</div>
                                  <div className="text-[10px] text-slate-500 font-mono truncate max-w-[160px]">{profile.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              {isUserAdmin ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[9px] font-bold uppercase tracking-wider font-mono shadow-md shadow-rose-500/5">
                                  Staff Access 👑
                                </span>
                              ) : (
                                <select
                                  value={profile.plan || 'free'}
                                  onChange={e => handleChangePlan(profile.user_id, profile.email, e.target.value)}
                                  disabled={actionLoading === profile.user_id + '_plan'}
                                  className={`bg-[#0a0b0f] border rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none transition-colors cursor-pointer ${
                                    profile.plan === 'pro' ? 'border-indigo-500/30 text-indigo-400'
                                    : profile.plan === 'team' ? 'border-purple-500/30 text-purple-400'
                                    : 'border-slate-800 text-slate-400'
                                  }`}
                                >
                                  <option value="free">free</option>
                                  <option value="pro">pro</option>
                                  {profile.plan === 'team' && <option value="team">team</option>}
                                </select>
                              )}
                              {!isUserAdmin && profile.pass_until && (
                                <div className="mt-1 text-[9px] font-bold text-emerald-500 whitespace-nowrap" title="Pro from a Khalti/eSewa or manual pass">
                                  NPR pass until {new Date(profile.pass_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </div>
                              )}
                            </td>
                            <td className="p-4">
                              {isUserAdmin ? (
                                <span className="text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wider italic">unlimited</span>
                              ) : (
                                <span className="font-mono text-slate-300">{profile.scans_used || 0}/{profile.scans_limit || 10}</span>
                              )}
                            </td>
                            <td className="p-4 text-[10px] text-slate-500 font-mono">
                              {profile.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '—'}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5">
                                {!isUserAdmin && (
                                  <button
                                    onClick={() => handleResetScans(profile.user_id, profile.email)}
                                    disabled={actionLoading === profile.user_id + '_scans'}
                                    title="Reset scan credits"
                                    className="p-1.5 text-slate-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-all"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <a
                                  href={`mailto:${profile.email}`}
                                  title="Email user"
                                  className="p-1.5 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ═══ ANALYTICS TAB ═══ */}
          {activeTab === 'analytics' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-400" /> Scan Activity
                  </h3>
                  <div className="space-y-4">
                    {[
                      { label: 'Scans Today', value: stats.scansToday, max: Math.max(stats.scansThisMonth, 1) },
                      { label: 'Scans This Week', value: stats.scansThisWeek, max: Math.max(stats.scansThisMonth, 1) },
                      { label: 'Scans This Month', value: stats.scansThisMonth, max: Math.max(stats.scansThisMonth, 1) },
                    ].map(item => (
                      <div key={item.label} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">{item.label}</span>
                          <span className="font-mono font-bold text-white">{item.value || 0}</span>
                        </div>
                        <div className="w-full bg-[#161a22] h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-indigo-500 h-full rounded-full transition-all"
                            style={{ width: `${Math.min((item.value / item.max) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" /> Growth Metrics
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Total Registered Users', value: stats.totalUsers, color: 'text-white' },
                      { label: 'Free Tier Users', value: stats.freeCount, color: 'text-slate-400' },
                      { label: 'Pro (card subscription)', value: stats.subscriberCount, color: 'text-indigo-400' },
                      { label: 'Pro (NPR pass)', value: stats.passCount, color: 'text-emerald-400' },
                      { label: 'Conversion Rate', value: `${stats.totalUsers ? Math.round(((stats.subscriberCount + stats.passCount) / stats.totalUsers) * 1000) / 10 : 0}%`, color: 'text-emerald-400' },
                      { label: 'NPR revenue (30 days)', value: formatNpr(stats.nprRevenue30), color: 'text-yellow-400' },
                    ].map(metric => (
                      <div key={metric.label} className="flex justify-between items-center border-b border-slate-900 pb-2 last:border-0">
                        <span className="text-xs text-slate-500">{metric.label}</span>
                        <span className={`text-sm font-bold font-mono ${metric.color}`}>{metric.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-indigo-400" /> Resume Pipeline Breakdown
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Saved in CV Builder', value: stats.savedCvs, icon: '⚙️' },
                    { label: 'Parsed Uploads', value: stats.totalUploaded, icon: '📄' },
                    { label: 'Total Documents', value: (stats.savedCvs || 0) + (stats.totalUploaded || 0), icon: '📦' },
                    { label: 'Avg per User', value: stats.totalUsers ? (((stats.savedCvs || 0) + (stats.totalUploaded || 0)) / stats.totalUsers).toFixed(1) : '0', icon: '👤' },
                  ].map(item => (
                    <div key={item.label} className="bg-[#08090d] border border-slate-900 rounded-xl p-4 text-center space-y-1">
                      <div className="text-2xl">{item.icon}</div>
                      <div className="text-xl font-black text-white">{item.value}</div>
                      <div className="text-[10px] text-slate-500">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ═══ FEATURE FLAGS TAB ═══ */}
          {activeTab === 'feature-flags' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                <p className="text-xs text-yellow-300/70 leading-relaxed">
                  Feature flags are stored locally in the browser. In production, connect these to a database-backed feature flag table for persistence across sessions.
                </p>
              </div>

              <div className="space-y-3">
                {flags.map(flag => (
                  <div key={flag.key} className="bg-[#0f1115]/60 border border-slate-850 rounded-xl p-5 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{flag.label}</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${
                          flag.enabled
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 border-slate-700 text-slate-500'
                        }`}>
                          {flag.enabled ? 'Live' : 'Off'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{flag.description}</p>
                      <code className="text-[10px] text-indigo-400 font-mono">{flag.key}</code>
                    </div>
                    <button
                      onClick={() => toggleFlag(flag.key)}
                      className={`shrink-0 transition-colors ${flag.enabled ? 'text-emerald-400 hover:text-red-400' : 'text-slate-600 hover:text-emerald-400'}`}
                      title={flag.enabled ? 'Disable feature' : 'Enable feature'}
                    >
                      {flag.enabled
                        ? <ToggleRight className="w-8 h-8" />
                        : <ToggleLeft className="w-8 h-8" />
                      }
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═══ REVENUE TAB ═══ */}
          {activeTab === 'revenue' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid md:grid-cols-3 gap-4">
                {[
                  {
                    label: 'Card subscriptions (MRR)',
                    value: stats.estimatedCardMRR != null ? formatMoney(stats.estimatedCardMRR, stats.cardCurrency) : '—',
                    sub: stats.estimatedCardMRR != null ? 'Estimate: subscribers × monthly price. Exact figures are in Stripe.' : 'Stripe is not set up',
                    color: 'text-indigo-500 dark:text-indigo-400', border: 'border-indigo-500/20', bg: 'bg-indigo-500/5',
                  },
                  {
                    label: 'Khalti/eSewa, last 30 days',
                    value: formatNpr(stats.nprRevenue30),
                    sub: 'Paid NPR passes. Details under NPR Payments.',
                    color: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5',
                  },
                  {
                    label: 'Paying share',
                    value: `${stats.totalUsers ? Math.round(((stats.subscriberCount + stats.passCount) / stats.totalUsers) * 1000) / 10 : 0}%`,
                    sub: `${stats.subscriberCount + stats.passCount} of ${stats.totalUsers} registered users have Pro`,
                    color: 'text-amber-500 dark:text-yellow-400', border: 'border-yellow-500/20', bg: 'bg-yellow-500/5',
                  },
                ].map(c => (
                  <div key={c.label} className={`${c.bg} border ${c.border} rounded-2xl p-6 space-y-2`}>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">{c.label}</span>
                    <div className={`text-3xl font-black ${c.color}`}>{c.value}</div>
                    <p className="text-[10px] text-slate-500">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Crown className="w-4 h-4 text-yellow-400" /> Users by plan
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-900 text-slate-500 uppercase tracking-wider font-mono text-[9px]">
                        <th className="p-3 text-left">Plan</th>
                        <th className="p-3 text-left">Users</th>
                        <th className="p-3 text-left">How they pay</th>
                        <th className="p-3 text-left">% of users</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                      {[
                        { plan: 'Free', count: stats.freeCount, how: '—', color: 'text-slate-500 dark:text-slate-400' },
                        {
                          plan: 'Pro (card)', count: stats.subscriberCount, color: 'text-indigo-500 dark:text-indigo-400',
                          how: stats.cardPricePerMonth != null ? `Stripe, ${formatMoney(stats.cardPricePerMonth, stats.cardCurrency)}/mo` : 'Stripe (or set by an admin)',
                        },
                        { plan: 'Pro (NPR pass)', count: stats.passCount, how: 'Khalti / eSewa, one-time', color: 'text-emerald-600 dark:text-emerald-400' },
                      ].map(row => (
                        <tr key={row.plan}>
                          <td className={`p-3 font-bold ${row.color}`}>{row.plan}</td>
                          <td className="p-3 font-mono text-slate-700 dark:text-slate-300">{row.count}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-400">{row.how}</td>
                          <td className="p-3 font-mono text-slate-500 dark:text-slate-400">{stats.totalUsers ? Math.round((row.count / stats.totalUsers) * 100) : 0}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ═══ NPR PAYMENTS TAB ═══ */}
          {activeTab === 'payments' && <PaymentsTab notify={showNotification} onAudit={logAuditAction} />}

          {/* ═══ BLOG CMS TAB ═══ */}
          {activeTab === 'blog' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white">Blog Posts</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{posts.length} article{posts.length !== 1 ? 's' : ''} published</p>
                </div>
                <button
                  onClick={() => {
                    setEditPost(null);
                    setBlogForm({ slug: '', title: '', description: '', author: 'myCVpal Team', readTime: '5 min read', publishedDate: new Date().toISOString().split('T')[0], content: '' });
                    setShowBlogForm(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> New Post
                </button>
              </div>

              {/* Blog Form Modal */}
              {showBlogForm && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-[#0f1115] border border-slate-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white text-sm">{editPost ? 'Edit Post' : 'New Blog Post'}</h3>
                      <button onClick={() => setShowBlogForm(false)} className="text-slate-500 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Title *</label>
                        <input value={blogForm.title} onChange={e => setBlogForm(p => ({ ...p, title: e.target.value }))} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="How to Beat ATS Filters" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Slug * {editPost ? '(read-only)' : ''}</label>
                        <input value={blogForm.slug} onChange={e => setBlogForm(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} readOnly={!!editPost} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50" placeholder="how-to-beat-ats" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Description</label>
                      <input value={blogForm.description} onChange={e => setBlogForm(p => ({ ...p, description: e.target.value }))} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="A short summary shown on the blog listing page" />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Author</label>
                        <input value={blogForm.author} onChange={e => setBlogForm(p => ({ ...p, author: e.target.value }))} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Read Time</label>
                        <input value={blogForm.readTime} onChange={e => setBlogForm(p => ({ ...p, readTime: e.target.value }))} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="5 min read" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Published Date</label>
                        <input type="date" value={blogForm.publishedDate} onChange={e => setBlogForm(p => ({ ...p, publishedDate: e.target.value }))} className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Content (Markdown) *</label>
                      <textarea
                        value={blogForm.content}
                        onChange={e => setBlogForm(p => ({ ...p, content: e.target.value }))}
                        rows={14}
                        className="w-full bg-[#161a22] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-indigo-500 resize-y"
                        placeholder="## Introduction&#10;&#10;Write your blog post content here using **Markdown**..."
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button onClick={() => setShowBlogForm(false)} className="px-4 py-2 text-xs text-slate-400 hover:text-white border border-slate-800 rounded-xl transition-colors">Cancel</button>
                      <button
                        onClick={handleBlogSave}
                        disabled={!blogForm.slug || !blogForm.title || !blogForm.content || actionLoading === 'blog_save'}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {actionLoading === 'blog_save' ? 'Saving...' : (editPost ? 'Update Post' : 'Publish Post')}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Posts List */}
              {blogLoading ? (
                <div className="text-center py-12 text-slate-500 text-xs">Loading posts...</div>
              ) : posts.length === 0 ? (
                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-12 text-center space-y-3">
                  <FileText className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-500">No blog posts yet.</p>
                  <p className="text-xs text-slate-600">Click "New Post" to write your first article.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {posts.map(post => (
                    <div key={post.slug} className="bg-[#0f1115]/60 border border-slate-850 rounded-xl p-5 flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="font-bold text-sm text-white truncate">{post.title}</div>
                        <div className="text-xs text-slate-500 truncate">{post.description}</div>
                        <div className="flex gap-3 text-[10px] font-mono text-slate-600">
                          <span>{post.publishedDate}</span>
                          <span>{post.author}</span>
                          <span>{post.readTime}</span>
                          <code className="text-indigo-400">/blog/{post.slug}</code>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a href={`/blog/${post.slug}`} target="_blank" rel="noopener" className="p-2 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all" title="Preview post">
                          <Eye className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => {
                            setEditPost(post);
                            setBlogForm({ ...post });
                            setShowBlogForm(true);
                          }}
                          className="p-2 text-slate-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-all"
                          title="Edit post"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleBlogDelete(post.slug)}
                          disabled={actionLoading === 'blog_delete_' + post.slug}
                          className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══ LEGAL PAGES TAB ═══ */}
          {activeTab === 'pages' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white">Legal Pages Editor</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Manage and surgically edit legal page documents</p>
                </div>
              </div>

              {/* Selector Buttons */}
              <div className="flex gap-2">
                {[
                  { key: 'privacy', label: 'Privacy Policy', path: '/privacy' },
                  { key: 'terms', label: 'Terms of Service', path: '/terms' },
                  { key: 'refund', label: 'Refund Policy', path: '/refund' }
                ].map(page => (
                  <button
                    key={page.key}
                    onClick={() => setSelectedPageKey(page.key as any)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                      selectedPageKey === page.key
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow shadow-indigo-600/10'
                        : 'border-slate-800 bg-[#0f1115] text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {page.label}
                  </button>
                ))}
              </div>

              {/* Editor Workspace */}
              {pagesLoading ? (
                <div className="text-center py-12 text-slate-500 text-xs">Loading page contents...</div>
              ) : (
                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-mono">Editing: <code className="text-indigo-400">content/{selectedPageKey}.md</code></span>
                    <a
                      href={`/${selectedPageKey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-500 hover:underline flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Live Page
                    </a>
                  </div>

                  <div>
                    <textarea
                      value={pageContent}
                      onChange={e => setPageContent(e.target.value)}
                      rows={18}
                      className="w-full bg-[#08090d] border border-slate-850 rounded-xl px-4 py-3 text-slate-100 text-xs font-mono focus:outline-none focus:border-indigo-500 transition-colors resize-y leading-relaxed"
                      placeholder="# Page Title\n\nWrite legal document content using standard Markdown..."
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      onClick={handlePageSave}
                      disabled={actionLoading === 'page_save' || !pageContent.trim()}
                      className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {actionLoading === 'page_save' ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═══ AUDIT LOG TAB ═══ */}
          {activeTab === 'audit' && (
            <div className="space-y-4 animate-fade-in">
              {auditLogs.length === 0 ? (
                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl p-12 text-center space-y-3">
                  <ClipboardList className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-500">No admin actions recorded yet this session.</p>
                  <p className="text-xs text-slate-600">Actions like plan changes, scan resets, and feature flag toggles will appear here.</p>
                </div>
              ) : (
                <div className="bg-[#0f1115]/60 border border-slate-850 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-900 bg-[#08090d] text-slate-500 uppercase tracking-wider font-mono text-[9px]">
                          <th className="p-4 text-left">Timestamp</th>
                          <th className="p-4 text-left">Action</th>
                          <th className="p-4 text-left">Target</th>
                          <th className="p-4 text-left">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900">
                        {auditLogs.map(log => (
                          <tr key={log.id} className="hover:bg-slate-900/10">
                            <td className="p-4 font-mono text-[10px] text-slate-500">
                              {new Date(log.created_at).toLocaleTimeString()}
                            </td>
                            <td className="p-4">
                              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                log.action.includes('PLAN') ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                                : log.action.includes('RESET') ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                              }`}>
                                {log.action}
                              </span>
                            </td>
                            <td className="p-4 font-mono text-[10px] text-slate-400">{log.target_email}</td>
                            <td className="p-4 text-slate-500">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
