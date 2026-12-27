'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Download,
  Sparkles,
  Save,
  FolderOpen,
  FileText,
  FileType2,
  Code2,
  ExternalLink,
  Crown,
  Eye,
  PenLine,
  Palette,
  Gauge,
  ChevronDown,
  ChevronRight,
  EyeOff,
  Undo2,
  ScanSearch,
  Plus,
  Trash2,
  Loader2,
  User,
  BookOpen,
} from 'lucide-react';
import {
  ResumeData,
  SectionKey,
  emptyResume,
  normalizeResume,
  allSectionKeys,
  sectionTitle,
  hasSectionContent,
  newId,
} from '@/lib/cv/schema';
import { getTemplate } from '@/lib/cv/templates';
import { SAMPLES, getSample } from '@/lib/cv/samples';
import { renderCvText } from '@/lib/cv/text';
import { scoreCv } from '@/lib/cv/score';
import { BasicsEditor, sectionEditor, AiHooks } from './sections';
import DesignPanel from './DesignPanel';
import ScorePanel from './ScorePanel';
import MagicBuild from './MagicBuild';
import { Btn, Modal, Notice, ProBadge } from './ui';

const PdfPreview = dynamic(() => import('./PdfPreview'), {
  ssr: false,
  loading: () => <div className="mt-4 w-full aspect-[1/1.414] animate-pulse rounded-sm bg-white shadow-lg" />,
});

const STORAGE_KEY = 'mycvfriend_cv_v3';
const DOC_ID_KEY = 'mycvfriend_cv_doc_id';
const LEGACY_KEY = 'resumeai_builder_v2';

interface Entitlements {
  signedIn: boolean;
  plan: string;
  isPro: boolean;
  isAdmin: boolean;
  name?: string | null;
  email?: string | null;
  aiAvailable: boolean;
  limits: { savedCvs: number; pdfFooter: string };
}

interface SavedDoc {
  id: string;
  title: string;
  template: string;
  updated_at: string;
}

type Tab = 'content' | 'design' | 'score';
type Format = 'pdf' | 'docx' | 'tex' | 'txt';

/** Converts the previous builder's saved form into the new format. */
function migrateLegacy(raw: string): ResumeData | null {
  try {
    const p = JSON.parse(raw);
    if (!p?.personalInfo) return null;
    const pi = p.personalInfo;
    return normalizeResume({
      basics: { name: pi.name, email: pi.email, phone: pi.phone, location: pi.location, linkedin: pi.linkedin, github: pi.github, website: pi.portfolio },
      experience: (p.workExperience || []).map((w: any) => ({ title: w.title, company: w.company, location: w.location, startDate: w.startDate, endDate: w.endDate, bullets: w.bullets })),
      education: (p.education || []).map((e: any) => ({ degree: [e.degree, e.field].filter(Boolean).join(' in '), school: e.school, endDate: e.graduationYear, grade: e.gpa })),
      skills: Array.isArray(p.skills) && p.skills.length ? [{ name: '', items: p.skills }] : [],
      projects: (p.projects || []).map((x: any) => ({ name: x.name, description: x.description, tech: x.techStack, url: x.url })),
    });
  } catch {
    return null;
  }
}

function hasAnyContent(d: ResumeData) {
  return !!(d.basics.name || d.basics.summary || d.experience.some((x) => x.title || x.company));
}

export default function CvBuilder() {
  const router = useRouter();
  const params = useSearchParams();

  const [cv, setCv] = useState<ResumeData>(() => emptyResume());
  const [hydrated, setHydrated] = useState(false);
  const [ent, setEnt] = useState<Entitlements | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('content');
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [openPanel, setOpenPanel] = useState<string | null>('basics');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success' | 'warn'; text: React.ReactNode } | null>(null);
  const [upgradeMsg, setUpgradeMsg] = useState<string | null>(null);
  const [magicOpen, setMagicOpen] = useState(false);
  const [magicText, setMagicText] = useState<string | undefined>();
  const [pages, setPages] = useState(1);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [cloudSavedAt, setCloudSavedAt] = useState<Date | null>(null);
  const [dirtySinceCloud, setDirtySinceCloud] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [docs, setDocs] = useState<SavedDoc[] | null>(null);
  const [docsLimit, setDocsLimit] = useState<number>(1);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [undoSnap, setUndoSnap] = useState<ResumeData | null>(null);
  const [jd, setJd] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  const isPro = !!ent?.isPro;
  const aiEnabled = isPro && !!ent?.aiAvailable;
  const template = getTemplate(cv.settings.template);
  const lockedTemplate = template.tier === 'pro' && !!ent && !isPro;

  const edit = useCallback((fn: (d: ResumeData) => void) => {
    setCv((prev) => {
      const d = structuredClone(prev);
      fn(d);
      return d;
    });
    setDirtySinceCloud(true);
  }, []);

  const snapshot = useCallback(() => setUndoSnap(structuredClone(cv)), [cv]);

  const replaceCv = useCallback(
    (next: ResumeData, message?: React.ReactNode) => {
      if (hasAnyContent(cv)) setUndoSnap(structuredClone(cv));
      setCv(next);
      setDirtySinceCloud(true);
      if (message) setNotice({ tone: 'success', text: message });
    },
    [cv],
  );

  // ── Load ────────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let initial: ResumeData | null = null;
      let initialDocId: string | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) initial = normalizeResume(JSON.parse(raw), { keepEmptyLines: true });
        else {
          const legacy = localStorage.getItem(LEGACY_KEY);
          if (legacy) initial = migrateLegacy(legacy);
        }
        initialDocId = localStorage.getItem(DOC_ID_KEY);
      } catch {
        /* ignore corrupt storage */
      }

      const sampleId = params.get('sample');
      const docParam = params.get('doc');
      if (sampleId && getSample(sampleId)) {
        initial = structuredClone(getSample(sampleId)!.data);
        initialDocId = null;
      } else if (docParam) {
        try {
          const res = await fetch(`/api/cv/documents/${encodeURIComponent(docParam)}`);
          if (res.ok) {
            const j = await res.json();
            initial = normalizeResume(j.document.data, { keepEmptyLines: true });
            initialDocId = j.document.id;
          }
        } catch {
          /* fall back to local copy */
        }
      }
      if (!initial) initial = emptyResume();
      const tplParam = params.get('template');
      if (tplParam && getTemplate(tplParam).id === tplParam) {
        initial = { ...initial, settings: { ...initial.settings, template: tplParam, accent: '' } };
        setTab('content');
      }
      if (cancelled) return;
      setCv(initial);
      setDocId(initialDocId);
      setHydrated(true);

      try {
        const imported = sessionStorage.getItem('builder_import_text');
        if (imported) {
          sessionStorage.removeItem('builder_import_text');
          setMagicText(imported);
          setMagicOpen(true);
        }
      } catch {
        /* ignore */
      }
      if (params.get('ai') === '1') setMagicOpen(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetch('/api/cv/entitlements', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setEnt(j))
      .catch(() =>
        setEnt({ signedIn: true, plan: 'free', isPro: false, isAdmin: false, aiAvailable: false, limits: { savedCvs: 1, pdfFooter: '' } }),
      );
  }, []);

  // ── Autosave to this browser ────────────────────────────────────────────
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cv));
        if (docId) localStorage.setItem(DOC_ID_KEY, docId);
        else localStorage.removeItem(DOC_ID_KEY);
      } catch {
        /* storage full or disabled */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [cv, docId, hydrated]);

  // Close the download menu on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  // ── API helpers ─────────────────────────────────────────────────────────
  const requirePro = useCallback((msg: string) => setUpgradeMsg(msg), []);

  const callAi = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      if (!isPro) {
        requirePro('AI writing is part of myCVpal Pro.');
        throw new Error('AI writing is a Pro feature.');
      }
      const res = await fetch('/api/cv/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) requirePro(j.error || 'This is a Pro feature.');
      if (res.status === 401) router.push('/login?callbackUrl=/dashboard/builder');
      if (!res.ok) throw new Error(j.error || 'The AI writer is unavailable right now. Please try again.');
      return j;
    },
    [isPro, requirePro, router],
  );

  const ai: AiHooks = useMemo(
    () => ({
      enabled: aiEnabled,
      isPro,
      run: (action, payload) => callAi(action, payload),
      onLocked: () =>
        isPro
          ? setNotice({ tone: 'warn', text: 'The AI service is not configured on this server yet.' })
          : requirePro('Let AI write and polish your summary and bullet points with myCVpal Pro.'),
    }),
    [aiEnabled, isPro, callAi, requirePro],
  );

  const buildWithAi = async (input: { text: string; targetRole: string; jobDescription: string }) => {
    const j = await callAi('build', { ...input, current: cv });
    const next = normalizeResume(j.data, { keepEmptyLines: true });
    replaceCv(
      next,
      <>
        Your CV is ready. Review every line, add anything missing, then download.
        {j.warnings?.length ? (
          <span className="block mt-1 text-amber-700 dark:text-amber-300">
            Please verify these numbers, they were not in your text: {j.warnings.join(', ')}.
          </span>
        ) : null}
      </>,
    );
    setOpenPanel('basics');
    setTab('content');
    setMobileView('preview');
  };

  const download = async (format: Format) => {
    setMenuOpen(false);
    if (!isPro && (format === 'docx' || format === 'tex')) {
      return requirePro(format === 'docx' ? 'Download your CV as an editable Word (.docx) file with Pro.' : 'Export LaTeX for Overleaf with Pro.');
    }
    if (lockedTemplate) return requirePro(`The ${template.name} template is a Pro design. Upgrade to download it, or switch to Classic, Simple ATS or Nova (free).`);
    setExporting(format);
    try {
      const res = await fetch('/api/cv/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: cv, format }),
      });
      if (res.status === 401) return router.push('/login?callbackUrl=/dashboard/builder');
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        if (j.upgrade) return requirePro(j.error);
        throw new Error(j.error || 'Download failed.');
      }
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || `CV.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e: any) {
      setNotice({ tone: 'error', text: e?.message || 'Download failed.' });
    } finally {
      setExporting(null);
    }
  };

  const openInOverleaf = async () => {
    setMenuOpen(false);
    if (!isPro) return requirePro('Open your CV in Overleaf (LaTeX) with Pro.');
    setExporting('overleaf');
    try {
      const res = await fetch('/api/cv/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: cv, format: 'tex' }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Export failed.');
      const tex = await res.text();
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = 'https://www.overleaf.com/docs';
      form.target = '_blank';
      const add = (name: string, value: string) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.appendChild(input);
      };
      add('encoded_snip', encodeURIComponent(tex));
      add('snip_name', 'cv.tex');
      add('engine', 'pdflatex');
      document.body.appendChild(form);
      form.submit();
      form.remove();
    } catch (e: any) {
      setNotice({ tone: 'error', text: e?.message || 'Could not open Overleaf.' });
    } finally {
      setExporting(null);
    }
  };

  const saveToAccount = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/cv/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: docId, data: cv }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 402) return requirePro(j.error);
      if (!res.ok) throw new Error(j.error || 'Could not save.');
      setDocId(j.document.id);
      setCloudSavedAt(new Date());
      setDirtySinceCloud(false);
      setDocs(null);
    } catch (e: any) {
      setNotice({ tone: 'warn', text: e?.message || 'Could not save to your account. Your CV is still saved in this browser.' });
    } finally {
      setSaving(false);
    }
  };

  const loadDocs = async () => {
    setDocsOpen(true);
    try {
      const res = await fetch('/api/cv/documents');
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not load your CVs.');
      setDocs(j.documents);
      setDocsLimit(j.limit);
    } catch (e: any) {
      setDocs([]);
      setNotice({ tone: 'warn', text: e?.message });
    }
  };

  const openDoc = async (id: string) => {
    try {
      const res = await fetch(`/api/cv/documents/${id}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      replaceCv(normalizeResume(j.document.data, { keepEmptyLines: true }));
      setDocId(j.document.id);
      setDirtySinceCloud(false);
      setCloudSavedAt(new Date(j.document.updated_at));
      setDocsOpen(false);
    } catch (e: any) {
      setNotice({ tone: 'error', text: e?.message || 'Could not open that CV.' });
    }
  };

  const deleteDoc = async (id: string) => {
    if (!confirm('Delete this saved CV from your account?')) return;
    const res = await fetch(`/api/cv/documents/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setDocs((d) => d?.filter((x) => x.id !== id) ?? null);
      if (id === docId) setDocId(null);
    }
  };

  const newCv = () => {
    replaceCv({ ...emptyResume(cv.settings.template), settings: { ...cv.settings, hiddenSections: emptyResume().settings.hiddenSections } });
    setDocId(null);
    setDocsOpen(false);
    setOpenPanel('basics');
  };

  const sendToScanner = async () => {
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: `${cv.title || cv.basics.name || 'My CV'} (CV Builder)`, content_text: renderCvText(cv) }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      router.push(`/dashboard?tab=scanner&resume=${encodeURIComponent(j.id)}`);
    } catch (e: any) {
      setNotice({ tone: 'error', text: e?.message || 'Could not send the CV to the scanner.' });
    }
  };

  const score = useMemo(() => scoreCv(cv), [cv]);
  const keys = allSectionKeys(cv);
  const hidden = new Set(cv.settings.hiddenSections);
  const watermark = lockedTemplate ? 'PRO TEMPLATE PREVIEW' : undefined;
  const footerNote = ent && !isPro ? ent.limits.pdfFooter || undefined : undefined;

  const cloudStatus = saving
    ? 'Saving…'
    : cloudSavedAt && !dirtySinceCloud
      ? `Saved to account ${cloudSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : 'Auto-saved in this browser';

  // ── Render ──────────────────────────────────────────────────────────────
  const panelHeader = (id: string, title: string, opts: { icon?: React.ReactNode; hiddenKey?: SectionKey; empty?: boolean } = {}) => {
    const isOpen = openPanel === id;
    const isHidden = opts.hiddenKey ? hidden.has(opts.hiddenKey) : false;
    return (
      <div className="flex items-center gap-2 px-4 py-3">
        <button type="button" onClick={() => setOpenPanel(isOpen ? null : id)} className="flex flex-1 items-center gap-2 text-left min-w-0">
          {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
          {opts.icon}
          <span className={`text-sm font-bold truncate ${isHidden ? 'text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>{title}</span>
          {isHidden && <span className="text-[10px] font-semibold uppercase text-slate-400 bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-0.5">Hidden</span>}
          {!isHidden && opts.empty && <span className="text-[10px] font-semibold text-slate-400">empty</span>}
        </button>
        {opts.hiddenKey && (
          <button
            type="button"
            title={isHidden ? 'Show this section in the CV' : 'Hide this section from the CV'}
            onClick={() =>
              edit((d) => {
                const h = new Set(d.settings.hiddenSections);
                if (h.has(opts.hiddenKey!)) h.delete(opts.hiddenKey!);
                else h.add(opts.hiddenKey!);
                d.settings.hiddenSections = Array.from(h);
              })
            }
            className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    );
  };

  const contentTab = (
    <div className="space-y-3">
      <div className="rounded-2xl border border-violet-200 dark:border-violet-500/25 bg-brand-50 dark:bg-brand-500/10 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <div className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-violet-600" /> Build it for me with AI {!isPro && <ProBadge />}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Upload your old CV or paste your details. Get a polished ATS CV in about 30 seconds.</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="ai" onClick={() => setMagicOpen(true)}>
            <Sparkles className="w-4 h-4" /> AI build
          </Btn>
          <Btn onClick={() => setExamplesOpen(true)}>
            <BookOpen className="w-4 h-4" /> Examples
          </Btn>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1115]">
        {panelHeader('basics', 'Personal information', { icon: <User className="w-4 h-4 text-indigo-500" /> })}
        {openPanel === 'basics' && (
          <div className="px-4 pb-4">
            <BasicsEditor data={cv} edit={edit} />
          </div>
        )}
      </div>

      {keys.map((k) => (
        <div key={k} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1115]">
          {panelHeader(k, sectionTitle(cv, k), { hiddenKey: k, empty: !hasSectionContent(cv, k) })}
          {openPanel === k && <div className="px-4 pb-4">{sectionEditor(k, { data: cv, edit, ai })}</div>}
        </div>
      ))}

      <button
        type="button"
        onClick={() => {
          const id = newId('cs');
          edit((d) => {
            d.customSections.push({ id, title: 'Additional Information', items: [{ id: newId('ci'), heading: '', subheading: '', date: '', bullets: [''] }] });
            d.settings.sectionOrder = allSectionKeys(d);
          });
          setOpenPanel(`custom:${id}`);
        }}
        className="w-full rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-3 text-xs font-semibold text-slate-500 hover:text-indigo-600 hover:border-indigo-400 flex items-center justify-center gap-1.5"
      >
        <Plus className="w-3.5 h-3.5" /> Add a custom section (Volunteering, Training, Publications…)
      </button>
    </div>
  );

  const tabs: { id: Tab; label: string; icon: React.ElementType; badge?: React.ReactNode }[] = [
    { id: 'content', label: 'Content', icon: PenLine },
    { id: 'design', label: 'Design', icon: Palette },
    {
      id: 'score',
      label: 'Score & Match',
      icon: Gauge,
      badge: (
        <span className={`ml-1 rounded-full px-1.5 text-[10px] font-bold ${score.score >= 85 ? 'bg-emerald-100 text-emerald-700' : score.score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
          {score.score}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07080a] text-slate-800 dark:text-slate-100">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-900 bg-white/90 dark:bg-[#0a0c10]/90 backdrop-blur">
        <div className="flex items-center gap-2 px-3 sm:px-5 h-14">
          <Link href="/dashboard" className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900" title="Back to dashboard">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <input
              value={cv.title}
              onChange={(e) => edit((d) => void (d.title = e.target.value))}
              className="w-full max-w-xs bg-transparent text-sm font-bold text-slate-800 dark:text-white outline-none rounded px-1 -mx-1 hover:bg-slate-100 dark:hover:bg-slate-900 focus:bg-slate-100 dark:focus:bg-slate-900"
              aria-label="CV name"
            />
            <div className="text-[10px] text-slate-400 px-0 truncate">
              {cloudStatus} · {template.name} template{pages > 1 ? ` · ${pages} pages` : ''}
            </div>
          </div>
          {undoSnap && (
            <Btn size="sm" variant="ghost" onClick={() => (setCv(undoSnap), setUndoSnap(null))} title="Undo the last big change">
              <Undo2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Undo</span>
            </Btn>
          )}
          <Btn size="sm" variant="ghost" onClick={loadDocs} title="My saved CVs">
            <FolderOpen className="w-4 h-4" /> <span className="hidden md:inline">My CVs</span>
          </Btn>
          <Btn size="sm" onClick={saveToAccount} loading={saving} title="Save to your account">
            {!saving && <Save className="w-4 h-4" />} <span className="hidden sm:inline">Save</span>
          </Btn>
          <div className="relative" ref={menuRef}>
            <Btn size="sm" variant="primary" onClick={() => setMenuOpen((v) => !v)} loading={!!exporting}>
              {!exporting && <Download className="w-4 h-4" />} Download <ChevronDown className="w-3.5 h-3.5" />
            </Btn>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1115] shadow-xl p-1.5 z-40">
                {[
                  { f: 'pdf' as Format, icon: FileText, label: 'PDF', desc: 'Best for applying online. ATS-readable text.', pro: false },
                  { f: 'docx' as Format, icon: FileType2, label: 'Word (.docx)', desc: 'Editable in Word / Google Docs.', pro: true },
                  { f: 'txt' as Format, icon: FileText, label: 'Plain text (.txt)', desc: 'For pasting into job portal forms.', pro: false },
                  { f: 'tex' as Format, icon: Code2, label: 'LaTeX (.tex)', desc: 'Source file for LaTeX users.', pro: true },
                ].map((o) => (
                  <button key={o.f} type="button" onClick={() => download(o.f)} className="w-full flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900">
                    <o.icon className="w-4 h-4 mt-0.5 text-slate-400" />
                    <span className="flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {o.label} {o.pro && !isPro && <ProBadge />}
                      </span>
                      <span className="block text-[11px] text-slate-400">{o.desc}</span>
                    </span>
                  </button>
                ))}
                <button type="button" onClick={openInOverleaf} className="w-full flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900">
                  <ExternalLink className="w-4 h-4 mt-0.5 text-slate-400" />
                  <span className="flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Open in Overleaf {!isPro && <ProBadge />}</span>
                    <span className="block text-[11px] text-slate-400">Edit the LaTeX version online.</span>
                  </span>
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button type="button" onClick={sendToScanner} className="w-full flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900">
                  <ScanSearch className="w-4 h-4 mt-0.5 text-slate-400" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Scan against a job</span>
                    <span className="block text-[11px] text-slate-400">Send this CV to the ATS Scanner.</span>
                  </span>
                </button>
              </div>
            )}
          </div>
          {ent && !isPro && (
            <Link href="/pricing" className="hidden lg:inline-flex items-center gap-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 text-xs font-bold">
              <Crown className="w-3.5 h-3.5" /> Upgrade
            </Link>
          )}
        </div>
      </header>

      {notice && (
        <div className="px-3 sm:px-5 pt-3">
          <Notice tone={notice.tone} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* Editor */}
        <main className={`${mobileView === 'edit' ? 'block' : 'hidden'} lg:block px-3 sm:px-5 pt-4 pb-28 lg:pb-10 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto`}>
          <div className="mx-auto max-w-2xl">
            <div className="mb-4 inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1115] p-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${tab === t.id ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                >
                  <t.icon className="w-4 h-4" /> {t.label}
                  {t.badge}
                </button>
              ))}
            </div>
            {!hydrated ? (
              <div className="flex items-center gap-2 text-sm text-slate-500 py-10">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading your CV…
              </div>
            ) : tab === 'content' ? (
              contentTab
            ) : tab === 'design' ? (
              <DesignPanel data={cv} edit={edit} isPro={isPro} />
            ) : (
              <ScorePanel
                data={cv}
                edit={edit}
                jd={jd}
                setJd={setJd}
                aiEnabled={aiEnabled}
                isPro={isPro}
                onLocked={() => ai.onLocked()}
                runTailor={(j) => callAi('tailor', { data: cv, jobDescription: j })}
                snapshot={snapshot}
              />
            )}
          </div>
        </main>

        {/* Preview */}
        <aside className={`${mobileView === 'preview' ? 'block' : 'hidden'} lg:block bg-slate-200/70 dark:bg-[#0d0f14] lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto px-3 sm:px-8 pt-4 pb-28 lg:pb-10`}>
          <div className="mx-auto max-w-[820px]">
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Live preview: exactly what you&apos;ll download.</span>
              {pages > 2 && <span className="text-amber-700 font-semibold">{pages} pages. Recruiters prefer 1–2.</span>}
            </div>
            {lockedTemplate && (
              <div className="mt-2">
                <Notice tone="warn">
                  <strong>{template.name}</strong> is a Pro template, shown with a watermark. <Link href="/pricing" className="underline font-semibold">Upgrade</Link> to download it, or pick Classic, Simple ATS or Nova in Design (free).
                </Notice>
              </div>
            )}
            {previewError && (
              <div className="mt-2">
                <Notice tone="error">{previewError}</Notice>
              </div>
            )}
            {hydrated && <PdfPreview data={cv} watermark={watermark} footerNote={footerNote} onPageCount={setPages} onError={setPreviewError} />}
          </div>
        </aside>
      </div>

      {/* Mobile switcher */}
      <div className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-30 inline-flex rounded-full bg-slate-900 text-white shadow-2xl p-1">
        <button type="button" onClick={() => setMobileView('edit')} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold ${mobileView === 'edit' ? 'bg-white text-slate-900' : ''}`}>
          <PenLine className="w-4 h-4" /> Edit
        </button>
        <button type="button" onClick={() => setMobileView('preview')} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold ${mobileView === 'preview' ? 'bg-white text-slate-900' : ''}`}>
          <Eye className="w-4 h-4" /> Preview
        </button>
      </div>

      <MagicBuild
        open={magicOpen}
        onClose={() => setMagicOpen(false)}
        isPro={isPro}
        aiAvailable={!!ent?.aiAvailable}
        initialText={magicText}
        onBuild={buildWithAi}
      />

      {/* Examples */}
      <Modal open={examplesOpen} onClose={() => setExamplesOpen(false)} title="Start from an example CV" wide>
        <p className="text-xs text-slate-500 mb-4">Load a complete, recruiter-approved example and replace the details with yours. Your current CV can be restored with Undo.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {SAMPLES.map((s) => {
            const t = getTemplate(s.template);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  const data = structuredClone(s.data);
                  if (!isPro && t.tier === 'pro') data.settings.template = 'classic';
                  replaceCv(data, <>Loaded the {s.label} example. Replace the details with your own.</>);
                  setDocId(null);
                  setExamplesOpen(false);
                  setOpenPanel('basics');
                }}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2.5 hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/5"
              >
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.label}</div>
                <div className="text-[11px] text-slate-400">
                  {t.name} design{t.tier === 'pro' && !isPro ? ' (loads in Classic on Free)' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Saved CVs */}
      <Modal open={docsOpen} onClose={() => setDocsOpen(false)} title="My saved CVs">
        {docs === null ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : (
          <div className="space-y-2">
            {docs.length === 0 && <p className="text-sm text-slate-500">Nothing saved to your account yet. Click &ldquo;Save&rdquo; to keep this CV safe across devices.</p>}
            {docs.map((d) => (
              <div key={d.id} className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${d.id === docId ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-500/5' : 'border-slate-200 dark:border-slate-800'}`}>
                <button type="button" onClick={() => openDoc(d.id)} className="flex-1 text-left min-w-0">
                  <div className="text-sm font-semibold truncate">{d.title}</div>
                  <div className="text-[11px] text-slate-400">
                    {getTemplate(d.template).name} · updated {new Date(d.updated_at).toLocaleDateString()}
                    {d.id === docId ? ' · open now' : ''}
                  </div>
                </button>
                <button type="button" onClick={() => deleteDoc(d.id)} className="p-1.5 rounded text-slate-400 hover:text-rose-600" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400">
                {docs.length} / {docsLimit} saved{!isPro ? ' · Pro: save a version for every job' : ''}
              </span>
              <Btn size="sm" onClick={newCv}>
                <Plus className="w-3.5 h-3.5" /> New blank CV
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Upgrade */}
      <Modal open={!!upgradeMsg} onClose={() => setUpgradeMsg(null)} title={<span className="flex items-center gap-2"><Crown className="w-4 h-4 text-amber-500" /> Upgrade to Pro</span>}>
        <p className="text-sm text-slate-600 dark:text-slate-300">{upgradeMsg}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          {[
            'AI CV writer: build a full CV from your old CV or notes',
            'AI rewrite of summary and bullet points',
            'Tailor your CV to each job advert in one click',
            '8 premium templates (Horizon, Aurora, Executive…)',
            'Word (.docx), LaTeX and Overleaf export, no footer',
            'Save a CV version for every job you apply for',
          ].map((f) => (
            <li key={f} className="flex gap-2">
              <span className="text-emerald-500 font-bold">✓</span> {f}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col sm:flex-row gap-2">
          <Link href="/pricing" className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4 py-2">
            <Crown className="w-4 h-4" /> See Pro plans
          </Link>
          <Btn onClick={() => setUpgradeMsg(null)}>Not now</Btn>
        </div>
      </Modal>
    </div>
  );
}
