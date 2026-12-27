'use client';

import React, { useState, useRef, useCallback } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Briefcase, Plus, Calendar, Building, Trash2, X,
  CheckCircle, AlertCircle, Sparkles, GripVertical,
  Link2, DollarSign, User, Mail, Loader2, CheckSquare,
  Square, FileText,
} from 'lucide-react';
import { JobApplication } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Task {
  id: string;
  text: string;
  done: boolean;
}

type StatusType = JobApplication['status'];

interface JobTrackerProps {
  jobs: JobApplication[];
  onJobsChange: (jobs: JobApplication[]) => void;
  userId: string;
  onNavigateToScan?: (jobId: string) => void;
}

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS: {
  id: StatusType;
  label: string;
  bg: string;
  border: string;
  text: string;
  dot: string;
  ring: string;
}[] = [
  { id: 'saved',        label: 'Saved',        bg: 'bg-indigo-500/5',  border: 'border-indigo-500/20',  text: 'text-indigo-400',  dot: 'bg-indigo-400',  ring: 'ring-indigo-500/30'  },
  { id: 'applied',      label: 'Applied',      bg: 'bg-blue-500/5',    border: 'border-blue-500/20',    text: 'text-blue-400',    dot: 'bg-blue-400',    ring: 'ring-blue-500/30'    },
  { id: 'phone_screen', label: 'Phone Screen', bg: 'bg-violet-500/5',  border: 'border-violet-500/20',  text: 'text-violet-400',  dot: 'bg-violet-400',  ring: 'ring-violet-500/30'  },
  { id: 'interview',    label: 'Interview',    bg: 'bg-amber-500/5',   border: 'border-amber-500/20',   text: 'text-amber-400',   dot: 'bg-amber-400',   ring: 'ring-amber-500/30'   },
  { id: 'offer',        label: 'Offer',        bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-400', ring: 'ring-emerald-500/30' },
  { id: 'rejected',     label: 'Rejected',     bg: 'bg-rose-500/5',    border: 'border-rose-500/20',    text: 'text-rose-400',    dot: 'bg-rose-400',    ring: 'ring-rose-500/30'    },
];

function scoreColorClass(score: number) {
  if (score >= 75) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  if (score >= 50) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
  return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
}

// ─── DraggableCard ────────────────────────────────────────────────────────────

function DraggableCard({
  job,
  onClick,
  onScanClick,
}: {
  job: JobApplication;
  onClick: () => void;
  onScanClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: job.id,
    data: { job },
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.25 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="relative bg-white dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 hover:border-indigo-500/30 rounded-xl p-3.5 shadow-sm transition-all group cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs leading-snug truncate">
            {job.job_title}
          </h4>
          <div className="flex items-center gap-1 text-slate-500 text-[10px] mt-0.5 truncate">
            <Building className="w-3 h-3 shrink-0" />
            <span className="truncate">{job.company}</span>
          </div>
        </div>

        <div className="shrink-0">
          {job.match_score != null ? (
            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${scoreColorClass(job.match_score)}`}>
              {job.match_score}%
            </span>
          ) : (
            <button
              onPointerDown={e => e.stopPropagation()}
              onClick={e => { e.stopPropagation(); onScanClick(); }}
              className="text-[9px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
              title="Run ATS Scan"
            >
              <Sparkles className="w-2.5 h-2.5" /> Scan
            </button>
          )}
        </div>
      </div>

      {job.interview_date && (
        <div className="flex items-center gap-1 text-violet-400 text-[9px] mb-2 bg-violet-500/5 px-2 py-1 rounded border border-violet-500/10">
          <Calendar className="w-3 h-3 shrink-0" />
          <span>{new Date(job.interview_date).toLocaleDateString()}</span>
        </div>
      )}

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
        <span className="text-[9px] text-slate-400">
          {new Date(job.created_at).toLocaleDateString()}
        </span>
        <button
          onPointerDown={e => e.stopPropagation()}
          onClick={e => { e.stopPropagation(); onClick(); }}
          className="text-[9px] text-slate-400 hover:text-indigo-400 font-semibold px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all"
        >
          Details
        </button>
      </div>

      <div className="absolute top-2.5 right-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <GripVertical className="w-3 h-3 text-slate-400" />
      </div>
    </div>
  );
}

// Ghost card shown in DragOverlay
function GhostCard({ job }: { job: JobApplication }) {
  return (
    <div className="bg-white dark:bg-[#0f1115] border-2 border-indigo-500/60 rounded-xl p-3.5 shadow-2xl shadow-indigo-500/25 w-56 rotate-2 opacity-95 pointer-events-none">
      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">{job.job_title}</h4>
      <div className="flex items-center gap-1 text-slate-400 text-[10px] mt-0.5">
        <Building className="w-3 h-3" />
        <span className="truncate">{job.company}</span>
      </div>
    </div>
  );
}

// ─── DroppableColumn ──────────────────────────────────────────────────────────

function DroppableColumn({
  column,
  jobs,
  onAddClick,
  onCardClick,
  onScanClick,
}: {
  column: typeof COLUMNS[number];
  jobs: JobApplication[];
  onAddClick: () => void;
  onCardClick: (job: JobApplication) => void;
  onScanClick: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`snap-start rounded-2xl border ${column.border} ${column.bg} p-4 flex flex-col min-h-[520px] w-60 shrink-0 transition-all duration-150 ${
        isOver ? `ring-2 ${column.ring} scale-[1.02]` : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200 dark:border-slate-900">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${column.dot}`} />
          <span className={`font-bold text-xs uppercase tracking-wider ${column.text}`}>
            {column.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800">
            {jobs.length}
          </span>
          <button
            onClick={onAddClick}
            className="w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            title={`Add to ${column.label}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
        {jobs.length === 0 ? (
          <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-[10px] text-slate-400 mt-2">
            Drop cards here
          </div>
        ) : (
          jobs.map(job => (
            <DraggableCard
              key={job.id}
              job={job}
              onClick={() => onCardClick(job)}
              onScanClick={() => onScanClick(job.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── JobDetailDrawer (4.2) ────────────────────────────────────────────────────

function JobDetailDrawer({
  job,
  onClose,
  onUpdate,
  onDelete,
  onScan,
}: {
  job: JobApplication;
  onClose: () => void;
  onUpdate: (updated: JobApplication) => void;
  onDelete: (id: string) => void;
  onScan: (id: string) => void;
}) {
  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  const [company, setCompany] = useState(job.company);
  const [jobTitle, setJobTitle] = useState(job.job_title);
  const [jobUrl, setJobUrl] = useState(job.job_url || '');
  const [salaryRange, setSalaryRange] = useState('');
  const [status, setStatus] = useState<StatusType>(job.status);
  const [interviewDate, setInterviewDate] = useState(
    job.interview_date ? new Date(job.interview_date).toISOString().split('T')[0] : ''
  );
  const [meetingLink, setMeetingLink] = useState(job.meeting_link || '');
  const [recruiterName, setRecruiterName] = useState(job.contact_name || '');
  const [recruiterEmail, setRecruiterEmail] = useState(job.contact_email || '');
  const [jobDescription, setJobDescription] = useState(job.job_description || '');
  const [notes, setNotes] = useState(job.notes || '');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const save = useCallback(async (updates: Partial<JobApplication>) => {
    setSaveStatus('saving');
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      onUpdate(data as JobApplication);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 1500);
    } catch {
      setSaveStatus('error');
    }
  }, [job.id, onUpdate]);

  const scheduleAutoSave = useCallback((updates: Partial<JobApplication>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveStatus('saving');
    saveTimer.current = setTimeout(() => save(updates), 1000);
  }, [save]);

  const blurSave = (updates: Partial<JobApplication>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    save(updates);
  };

  const addTask = () => {
    if (!newTaskText.trim()) return;
    setTasks(prev => [...prev, { id: Date.now().toString(), text: newTaskText.trim(), done: false }]);
    setNewTaskText('');
  };

  const fieldClass = 'w-full bg-slate-50 dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-indigo-500 transition-colors';
  const labelClass = 'block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1';

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="w-full max-w-md bg-white dark:bg-[#0b0d11] border-l border-slate-200 dark:border-slate-800 flex flex-col h-full shadow-2xl animate-slide-in-right overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex-1 min-w-0 pr-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">{job.job_title}</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{job.company}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {saveStatus === 'saving' && <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />}
            {saveStatus === 'saved' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            {saveStatus === 'error' && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status + Match Score */}
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className={labelClass}>Status</label>
              <select
                value={status}
                onChange={e => {
                  const s = e.target.value as StatusType;
                  setStatus(s);
                  save({ status: s });
                }}
                className={fieldClass}
              >
                <option value="saved">Saved</option>
                <option value="applied">Applied</option>
                <option value="phone_screen">Phone Screen</option>
                <option value="interview">Interview</option>
                <option value="offer">Offer</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            {job.match_score != null && (
              <div className="shrink-0 pb-0.5">
                <label className={labelClass}>ATS Score</label>
                <span className={`inline-block text-sm font-mono font-bold px-3 py-1.5 rounded-lg border ${scoreColorClass(job.match_score)}`}>
                  {job.match_score}%
                </span>
              </div>
            )}
          </div>

          {/* Company + Title */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Company</label>
              <input
                type="text"
                value={company}
                onChange={e => { setCompany(e.target.value); scheduleAutoSave({ company: e.target.value }); }}
                onBlur={() => blurSave({ company })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>Job Title</label>
              <input
                type="text"
                value={jobTitle}
                onChange={e => { setJobTitle(e.target.value); scheduleAutoSave({ job_title: e.target.value }); }}
                onBlur={() => blurSave({ job_title: jobTitle })}
                className={fieldClass}
              />
            </div>
          </div>

          {/* URL + Salary */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <Link2 className="w-3 h-3" /> Job URL
              </label>
              <input
                type="url"
                value={jobUrl}
                onChange={e => setJobUrl(e.target.value)}
                onBlur={() => blurSave({ job_url: jobUrl })}
                placeholder="https://..."
                className={fieldClass}
              />
            </div>
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <DollarSign className="w-3 h-3" /> Salary Range
              </label>
              <input
                type="text"
                value={salaryRange}
                onChange={e => setSalaryRange(e.target.value)}
                placeholder="e.g. $120k–$150k"
                className={fieldClass}
              />
            </div>
          </div>

          {/* Interview Date + Meeting Link */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <Calendar className="w-3 h-3" /> Interview Date
              </label>
              <input
                type="date"
                value={interviewDate}
                onChange={e => setInterviewDate(e.target.value)}
                onBlur={() => blurSave({
                  interview_date: interviewDate ? new Date(interviewDate).toISOString() : undefined,
                })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <Link2 className="w-3 h-3" /> Meeting Link
              </label>
              <input
                type="url"
                value={meetingLink}
                onChange={e => setMeetingLink(e.target.value)}
                onBlur={() => blurSave({ meeting_link: meetingLink })}
                placeholder="https://meet.google.com/..."
                className={fieldClass}
              />
            </div>
          </div>

          {/* Recruiter */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <User className="w-3 h-3" /> Recruiter Name
              </label>
              <input
                type="text"
                value={recruiterName}
                onChange={e => setRecruiterName(e.target.value)}
                onBlur={() => blurSave({ contact_name: recruiterName })}
                placeholder="Jane Doe"
                className={fieldClass}
              />
            </div>
            <div>
              <label className={`${labelClass} flex items-center gap-1`}>
                <Mail className="w-3 h-3" /> Recruiter Email
              </label>
              <input
                type="email"
                value={recruiterEmail}
                onChange={e => setRecruiterEmail(e.target.value)}
                onBlur={() => blurSave({ contact_email: recruiterEmail })}
                placeholder="hr@company.com"
                className={fieldClass}
              />
            </div>
          </div>

          {/* Job Description */}
          <div>
            <label className={`${labelClass} flex items-center gap-1`}>
              <FileText className="w-3 h-3 text-indigo-400" /> Job Description (for ATS Scanning)
            </label>
            <textarea
              rows={4}
              value={jobDescription}
              onChange={e => { setJobDescription(e.target.value); scheduleAutoSave({ job_description: e.target.value }); }}
              onBlur={() => blurSave({ job_description: jobDescription })}
              placeholder="Paste the full job description here..."
              className={`${fieldClass} resize-y`}
            />
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={e => { setNotes(e.target.value); scheduleAutoSave({ notes: e.target.value }); }}
              onBlur={() => blurSave({ notes })}
              placeholder="Interview notes, referrals, key contacts..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          {/* Tasks */}
          <div>
            <label className={labelClass}>Tasks Checklist</label>
            <div className="space-y-2 mb-2 min-h-[24px]">
              {tasks.length === 0 && (
                <p className="text-[10px] text-slate-400 italic">No tasks yet. Add one below.</p>
              )}
              {tasks.map(task => (
                <div key={task.id} className="flex items-center gap-2 group">
                  <button onClick={() => setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))} className="shrink-0">
                    {task.done
                      ? <CheckSquare className="w-4 h-4 text-indigo-400" />
                      : <Square className="w-4 h-4 text-slate-400" />
                    }
                  </button>
                  <span className={`flex-1 text-xs ${task.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                    {task.text}
                  </span>
                  <button
                    onClick={() => setTasks(prev => prev.filter(t => t.id !== task.id))}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-400 transition-all"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTaskText}
                onChange={e => setNewTaskText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTask()}
                placeholder="Add a task and press Enter..."
                className={`flex-1 ${fieldClass}`}
              />
              <button
                onClick={addTask}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold transition-all"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shrink-0">
          <div>
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-2 border border-rose-500/20 hover:bg-rose-500/10 rounded-lg text-xs font-semibold text-rose-400 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Sure?</span>
                <button
                  onClick={() => onDelete(job.id)}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-bold"
                >
                  Yes, delete
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs text-slate-400"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => onScan(job.id)}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 rounded-lg text-xs font-semibold transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" /> Scan Resume
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AddJobModal ──────────────────────────────────────────────────────────────

function AddJobModal({
  defaultStatus,
  userId,
  onClose,
  onAdd,
}: {
  defaultStatus: StatusType;
  userId: string;
  onClose: () => void;
  onAdd: (job: JobApplication) => void;
}) {
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [status, setStatus] = useState<StatusType>(defaultStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !jobTitle.trim()) {
      setError('Company and Job Title are required.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: company.trim(),
          job_title: jobTitle.trim(),
          job_url: jobUrl || null,
          job_description: jobDescription || null,
          status,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to add job.');
      }
      const data = await res.json();
      onAdd(data as JobApplication);
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to add job.');
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = 'w-full bg-slate-50 dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-indigo-500 transition-colors';
  const labelClass = 'block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-[#0b0d11] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-400" /> Add Job Application
          </h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Job Title <span className="text-rose-400">*</span></label>
              <input type="text" required value={jobTitle} onChange={e => setJobTitle(e.target.value)} placeholder="e.g. Senior Engineer" className={fieldClass} />
            </div>
            <div>
              <label className={labelClass}>Company <span className="text-rose-400">*</span></label>
              <input type="text" required value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Stripe" className={fieldClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Job URL</label>
              <input type="url" value={jobUrl} onChange={e => setJobUrl(e.target.value)} placeholder="https://..." className={fieldClass} />
            </div>
            <div>
              <label className={labelClass}>Column</label>
              <select value={status} onChange={e => setStatus(e.target.value as StatusType)} className={fieldClass}>
                <option value="saved">Saved</option>
                <option value="applied">Applied</option>
                <option value="phone_screen">Phone Screen</option>
                <option value="interview">Interview</option>
                <option value="offer">Offer</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div>
            <label className={`${labelClass} flex items-center gap-1`}>
              <FileText className="w-3 h-3" /> Job Description (for ATS Scanning)
            </label>
            <textarea
              rows={5}
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
              placeholder="Paste the full job description here..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold text-slate-500 transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Add Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main JobTracker ──────────────────────────────────────────────────────────

export default function JobTracker({ jobs, onJobsChange, userId, onNavigateToScan }: JobTrackerProps) {
  const [dragging, setDragging] = useState<JobApplication | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobApplication | null>(null);
  const [addingToColumn, setAddingToColumn] = useState<StatusType | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    const job = jobs.find(j => j.id === active.id);
    if (job) setDragging(job);
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;

    const activeJob = jobs.find(j => j.id === active.id);
    if (!activeJob) return;

    const targetColId = COLUMNS.find(c => c.id === over.id)?.id;
    if (!targetColId || targetColId === activeJob.status) return;

    // Optimistic update
    onJobsChange(jobs.map(j => j.id === activeJob.id ? { ...j, status: targetColId } : j));

    try {
      const res = await fetch(`/api/jobs/${activeJob.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetColId }),
      });
      if (!res.ok) throw new Error('Status update failed');
    } catch {
      // Revert on failure
      onJobsChange(jobs);
    }
  }

  const handleJobUpdate = useCallback((updated: JobApplication) => {
    onJobsChange(jobs.map(j => j.id === updated.id ? updated : j));
    setSelectedJob(updated);
  }, [jobs, onJobsChange]);

  const handleJobDelete = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      onJobsChange(jobs.filter(j => j.id !== id));
      setSelectedJob(null);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  }, [jobs, onJobsChange]);

  const handleScanFromDrawer = useCallback((jobId: string) => {
    setSelectedJob(null);
    onNavigateToScan?.(jobId);
  }, [onNavigateToScan]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-indigo-400" /> Application Pipeline
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Drag cards between columns to update status. Click a card to view details.
        </p>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {/* Horizontally scrollable board with snap on mobile */}
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory -mx-1 px-1">
          {COLUMNS.map(col => (
            <DroppableColumn
              key={col.id}
              column={col}
              jobs={jobs.filter(j => j.status === col.id)}
              onAddClick={() => setAddingToColumn(col.id)}
              onCardClick={job => setSelectedJob(job)}
              onScanClick={id => onNavigateToScan?.(id)}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={null}>
          {dragging ? <GhostCard job={dragging} /> : null}
        </DragOverlay>
      </DndContext>

      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onUpdate={handleJobUpdate}
          onDelete={handleJobDelete}
          onScan={handleScanFromDrawer}
        />
      )}

      {addingToColumn && (
        <AddJobModal
          defaultStatus={addingToColumn}
          userId={userId}
          onClose={() => setAddingToColumn(null)}
          onAdd={job => {
            onJobsChange([job, ...jobs]);
            setAddingToColumn(null);
          }}
        />
      )}
    </div>
  );
}
