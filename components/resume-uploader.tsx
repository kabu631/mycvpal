'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Eye,
  CheckCircle,
  AlertCircle,
  Loader2,
  Calendar,
  Layers,
  Plus
} from 'lucide-react';

import { Resume } from '@/types';

interface ResumeUploaderProps {
  resumes: Resume[];
  onResumesChange: (resumes: Resume[]) => void;
  userId: string;
}

export default function ResumeUploader({ resumes, onResumesChange, userId }: ResumeUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewingResume, setViewingResume] = useState<Resume | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10MB limit.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const parseRes = await fetch('/api/resumes/parse', {
        method: 'POST',
        body: formData,
      });

      if (!parseRes.ok) {
        const errJson = await parseRes.json();
        throw new Error(errJson.error || 'Failed to parse resume.');
      }

      const result = await parseRes.json();
      const defaultTitle = file.name.replace(/\.[^/.]+$/, '');

      // Save parsed resume to MongoDB via API
      const saveRes = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: defaultTitle, content_text: result.text }),
      });

      if (!saveRes.ok) {
        const errJson = await saveRes.json();
        throw new Error(errJson.error || 'Failed to save resume.');
      }

      const newResume = await saveRes.json();
      onResumesChange([newResume, ...resumes]);
      setSuccess(`Successfully parsed and saved "${defaultTitle}"!`);

      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'resume_uploaded');
      }
    } catch (err: unknown) {
      console.error(err);
      setError((err as Error).message || 'An unexpected error occurred during upload.');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this resume? All associated scan records will be deleted as well.')) {
      return;
    }

    try {
      const res = await fetch(`/api/resumes/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to delete resume.');
      }
      onResumesChange(resumes.filter(r => r.id !== id));
      setSuccess('Resume successfully deleted.');
      if (viewingResume?.id === id) {
        setViewingResume(null);
      }
    } catch (err: unknown) {
      console.error(err);
      setError((err as Error).message || 'Failed to delete resume.');
    }
  };

  const handleUpdateTitle = async (id: string) => {
    if (!editedTitle.trim()) return;

    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editedTitle }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to update title.');
      }
      onResumesChange(resumes.map(r => (r.id === id ? { ...r, title: editedTitle } : r)));
      setIsEditingTitle(null);
    } catch (err) {
      console.error(err);
      setError('Failed to update resume title.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-400" /> Resume Repository
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Upload and manage your resume profiles. We parse files instantly using advanced text extractions.
          </p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-indigo-500/10 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Upload Document
        </button>
      </div>

      <form
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center relative overflow-hidden group min-h-[220px] ${
          dragActive
            ? 'border-indigo-500 bg-indigo-500/5 shadow-inner'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1115]/40 hover:bg-slate-200 dark:hover:bg-slate-900/40 hover:border-slate-700'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx,.txt"
          onChange={handleChange}
        />

        {loading ? (
          <div className="space-y-4">
            <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mx-auto" />
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-base">Parsing Document...</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-[280px] mx-auto">
                Running PDF/Word text extractions and optimizing fonts.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-w-[340px]">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center text-indigo-400 mx-auto group-hover:scale-110 transition-transform shadow-md">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                Drag and drop your file here, or <span className="text-indigo-400">browse</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Supports PDF, DOCX, and TXT (Max 10MB)
              </p>
            </div>
          </div>
        )}
      </form>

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

      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" /> Uploaded Profiles ({resumes.length})
        </h3>

        {resumes.length === 0 ? (
          <div className="border border-slate-200 dark:border-slate-900 rounded-2xl p-12 text-center bg-slate-50/50 dark:bg-[#0a0c10]/40">
            <FileText className="w-10 h-10 text-slate-600 mx-auto mb-4" />
            <h4 className="font-bold text-slate-600 dark:text-slate-400 mb-1">No resumes yet</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[280px] mx-auto">
              Get started by uploading your master resume above.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {resumes.map(resume => (
              <div
                key={resume.id}
                className="bg-white dark:bg-[#0f1115]/60 border border-slate-200 dark:border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-full">
                      {isEditingTitle === resume.id ? (
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="text"
                            value={editedTitle}
                            onChange={(e) => setEditedTitle(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 w-full font-semibold"
                            autoFocus
                          />
                          <button
                            onClick={() => handleUpdateTitle(resume.id)}
                            className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setIsEditingTitle(null)}
                            className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:text-slate-400"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <h4
                          onClick={() => {
                            setIsEditingTitle(resume.id);
                            setEditedTitle(resume.title);
                          }}
                          className="font-bold text-slate-800 dark:text-slate-200 text-sm group-hover:text-slate-900 dark:text-white cursor-pointer hover:underline underline-offset-4 decoration-slate-600 truncate"
                          title="Click to rename"
                        >
                          {resume.title}
                        </h4>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs mt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Uploaded {new Date(resume.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-900 pt-4 mt-5">
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
                    {resume.content_text.split(/\s+/).length} Words
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewingResume(resume)}
                      className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white hover:bg-slate-800 rounded-lg transition-all"
                      title="View Extracted Text"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(resume.id)}
                      className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      title="Delete Resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewingResume && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-3xl bg-white dark:bg-[#0b0c10] border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col max-h-[85vh] shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-900 p-5">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400 font-mono">Parsed Source Text</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mt-0.5">{viewingResume.title}</h3>
              </div>
              <button
                onClick={() => setViewingResume(null)}
                className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-900 rounded-xl transition-all"
              >
                Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto font-mono text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#07080a] whitespace-pre-wrap select-text">
              {viewingResume.content_text}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-900 p-4 bg-slate-50 dark:bg-[#0c0e13] flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
              <span>Characters: {viewingResume.content_text.length}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(viewingResume.content_text);
                  alert('Copied to clipboard!');
                }}
                className="text-xs text-indigo-400 font-semibold hover:underline"
              >
                Copy Content
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
