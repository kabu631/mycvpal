'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Upload, FileText, ClipboardPaste, Crown, Loader2 } from 'lucide-react';
import { Modal, Btn, Notice, AutoTextArea, Field, inputCls, labelCls } from './ui';

type Source = 'paste' | 'upload' | 'saved';

interface SavedResume {
  id: string;
  title: string;
  content_text: string;
  created_at: string;
}

export default function MagicBuild({
  open,
  onClose,
  isPro,
  aiAvailable,
  initialText,
  onBuild,
}: {
  open: boolean;
  onClose: () => void;
  isPro: boolean;
  aiAvailable: boolean;
  initialText?: string;
  onBuild: (input: { text: string; targetRole: string; jobDescription: string }) => Promise<void>;
}) {
  const [source, setSource] = useState<Source>('paste');
  const [text, setText] = useState(initialText ?? '');
  const [targetRole, setTargetRole] = useState('');
  const [jd, setJd] = useState('');
  const [showJd, setShowJd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedResume[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      setSource('paste');
    }
  }, [initialText]);

  useEffect(() => {
    if (!open || source !== 'saved' || saved) return;
    fetch('/api/resumes')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setSaved(Array.isArray(j) ? j : j.resumes ?? []))
      .catch(() => setSaved([]));
  }, [open, source, saved]);

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File is larger than 5 MB.');
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/resumes/parse', { method: 'POST', body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not read that file. Try a PDF or Word (.docx) file, or paste the text.');
      const t = String(j.text || '').trim();
      if (t.length < 40) throw new Error('We could not find text in that file (it may be a scanned image). Please paste the text instead.');
      setText(t);
      setSource('paste');
    } catch (e: any) {
      setError(e?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const build = async () => {
    setBusy(true);
    setError(null);
    try {
      await onBuild({ text, targetRole, jobDescription: showJd ? jd : '' });
      onClose();
    } catch (e: any) {
      setError(e?.message || 'AI request failed.');
    } finally {
      setBusy(false);
    }
  };

  const tabs: { id: Source; label: string; icon: React.ElementType }[] = [
    { id: 'paste', label: 'Paste text', icon: ClipboardPaste },
    { id: 'upload', label: 'Upload old CV', icon: Upload },
    { id: 'saved', label: 'My saved resumes', icon: FileText },
  ];

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      wide
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-500" /> Build my CV with AI
        </span>
      }
    >
      {!isPro ? (
        <div className="text-center py-6 space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
            <Crown className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">The AI CV writer is a Pro feature</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Paste anything (an old CV, LinkedIn profile or rough notes) and get a complete, recruiter-ready CV in about 30 seconds, then tailor it to every job.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Link href="/pricing" className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4 py-2">
              <Crown className="w-4 h-4" /> See Pro plans
            </Link>
            <Btn onClick={onClose}>Keep building manually (free)</Btn>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {!aiAvailable && <Notice tone="warn">The AI service is not configured on this server yet. Ask the site admin to set an AI API key.</Notice>}
          <p className="text-sm text-slate-500">
            Give us your old CV, LinkedIn &ldquo;About&rdquo; and experience, or rough notes. AI organises it into a polished ATS-friendly CV. <strong>It only uses facts you provide</strong>, so review the result before sending.
          </p>

          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSource(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${source === t.id ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {source === 'upload' && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) upload(f);
              }}
              className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center"
            >
              {uploading ? (
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" /> Reading your file…
                </div>
              ) : (
                <>
                  <Upload className="w-6 h-6 mx-auto text-slate-400" />
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Drop your CV here, or</p>
                  <Btn className="mt-2" onClick={() => fileRef.current?.click()}>
                    Choose a PDF or Word file
                  </Btn>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) upload(f);
                    }}
                  />
                </>
              )}
            </div>
          )}

          {source === 'saved' && (
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {saved === null ? (
                <div className="text-sm text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                </div>
              ) : saved.length === 0 ? (
                <p className="text-sm text-slate-500">No saved resumes yet. Upload one in your dashboard, or paste text instead.</p>
              ) : (
                saved.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setText(r.content_text || '');
                      setSource('paste');
                    }}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 hover:border-indigo-400"
                  >
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">{r.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{(r.content_text || '').slice(0, 120)}</div>
                  </button>
                ))
              )}
            </div>
          )}

          {source === 'paste' && (
            <div>
              <span className={labelCls}>Your information</span>
              <AutoTextArea
                value={text}
                onChange={setText}
                minRows={9}
                ariaLabel="Your information"
                placeholder={
                  'Example:\nRam Bahadur Thapa, Kathmandu, 98XXXXXXXX, ram@gmail.com\nWorked at Himalayan Bank as Customer Service Officer from 2021 to now. Handle 60+ customers a day, opened 300 new accounts last year, trained 3 new staff.\nBefore that intern at NIC Asia 2020 for 6 months.\nBBS from Shanker Dev Campus 2020, 3.4 GPA\nSkills: MS Office, Pumori banking software, English, Nepali, Hindi'
                }
              />
              <div className="mt-1 text-[11px] text-slate-400">{text.trim().split(/\s+/).filter(Boolean).length} words. More detail (numbers, tools, results) gives a better CV.</div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Target job title (optional)" value={targetRole} onChange={setTargetRole} placeholder="e.g. Relationship Manager" />
            <div className="flex items-end">
              <button type="button" onClick={() => setShowJd((v) => !v)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 pb-2">
                {showJd ? '− Remove job description' : '+ Add the job description to tailor it'}
              </button>
            </div>
          </div>
          {showJd && (
            <textarea className={`${inputCls} min-h-[110px]`} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job advert here…" aria-label="Job description" />
          )}

          {error && <Notice tone="error" onClose={() => setError(null)}>{error}</Notice>}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <p className="text-[11px] text-slate-400">This replaces the content of the CV you are editing. You can undo it.</p>
            <Btn variant="ai" onClick={build} loading={busy} disabled={text.trim().length < 40 || !aiAvailable}>
              <Sparkles className="w-4 h-4" /> {busy ? 'Writing your CV… (up to 40 s)' : 'Build my CV'}
            </Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}
