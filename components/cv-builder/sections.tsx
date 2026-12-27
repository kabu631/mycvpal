'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Sparkles, Check, X, AlertTriangle } from 'lucide-react';
import {
  ResumeData,
  BuiltInSectionKey,
  SectionKey,
  emptyExperience,
  emptyEducation,
  emptySkillGroup,
  emptyProject,
  emptyCertification,
  emptyAward,
  emptyLanguage,
  emptyReference,
  emptyCustomItem,
  emptyDetail,
  cleanLines,
  dateRange,
  DEFAULT_DECLARATION_TEXT,
} from '@/lib/cv/schema';
import { startsWithActionVerb } from '@/lib/cv/score';
import { getTemplate } from '@/lib/cv/templates';
import { Field, TextAreaField, BulletsField, Btn, ItemCard, Toggle, Notice, ProBadge, inputCls, labelCls } from './ui';

export type Edit = (fn: (d: ResumeData) => void) => void;

export interface AiHooks {
  /** Pro + server configured. */
  enabled: boolean;
  isPro: boolean;
  run: (action: 'summary' | 'bullets', payload: Record<string, unknown>) => Promise<any>;
  onLocked: () => void;
}

function move<T>(arr: T[], i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
}

function useOpen(initial: string | null = null) {
  const [open, setOpen] = useState<string | null>(initial);
  return { isOpen: (id: string) => open === id, toggle: (id: string) => setOpen((o) => (o === id ? null : id)), set: setOpen };
}

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/5 transition"
    >
      <Plus className="w-3.5 h-3.5" /> {children}
    </button>
  );
}

function AiButton({ ai, onClick, loading, children }: { ai: AiHooks; onClick: () => void; loading?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => (ai.enabled ? onClick() : ai.onLocked())}
      disabled={loading}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300 bg-violet-50 hover:bg-violet-100 dark:bg-violet-500/10 dark:hover:bg-violet-500/20 disabled:opacity-60 transition"
    >
      <Sparkles className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
      {loading ? 'Writing…' : children}
      {!ai.isPro && <ProBadge className="ml-0.5" />}
    </button>
  );
}

/** Shows an AI suggestion with Accept / Discard. */
function Suggestion({ title, lines, warnings, onAccept, onDiscard }: { title: string; lines: string[]; warnings: string[]; onAccept: () => void; onDiscard: () => void }) {
  return (
    <div className="rounded-xl border border-violet-200 dark:border-violet-500/30 bg-violet-50/70 dark:bg-violet-500/5 p-3 space-y-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1">
        <Sparkles className="w-3 h-3" /> {title}
      </div>
      {lines.length === 1 ? (
        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{lines[0]}</p>
      ) : (
        <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-200">
          {lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {warnings.length > 0 && (
        <div className="flex gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
          <span>Check these figures before accepting, they were not in your text: {warnings.join(', ')}</span>
        </div>
      )}
      <div className="flex gap-2">
        <Btn size="sm" variant="primary" onClick={onAccept}>
          <Check className="w-3.5 h-3.5" /> Use this
        </Btn>
        <Btn size="sm" variant="ghost" onClick={onDiscard}>
          <X className="w-3.5 h-3.5" /> Discard
        </Btn>
      </div>
    </div>
  );
}

function BulletTips({ bullets }: { bullets: string[] }) {
  const lines = cleanLines(bullets);
  if (!lines.length) return <>Start each line with an action verb (Led, Built, Increased…) and add a number where you can.</>;
  const noVerb = lines.filter((l) => !startsWithActionVerb(l)).length;
  const noNumber = lines.filter((l) => !/\d/.test(l)).length;
  const tips: string[] = [];
  if (noVerb) tips.push(`${noVerb} line${noVerb > 1 ? 's' : ''} could start with a stronger action verb`);
  if (noNumber === lines.length) tips.push('add at least one result with a number (%, time saved, team size, revenue)');
  if (lines.some((l) => l.length > 220)) tips.push('keep each line under ~2 lines on the page');
  if (!tips.length) return <span className="text-emerald-600 dark:text-emerald-400">Strong bullets: action verbs and measurable results.</span>;
  return <>Tip: {tips.join('; ')}.</>;
}

/** Comma-separated list input that doesn't fight the cursor. */
function CommaListInput({ items, onChange, placeholder }: { items: string[]; onChange: (items: string[]) => void; placeholder?: string }) {
  const parse = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
  const [text, setText] = useState(items.join(', '));
  useEffect(() => {
    if (parse(text).join('|') !== items.join('|')) setText(items.join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  return (
    <input
      className={inputCls}
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parse(e.target.value));
      }}
    />
  );
}

// ─── Basics ──────────────────────────────────────────────────────────────────

export function BasicsEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  const b = data.basics;
  const set = (k: keyof typeof b) => (v: string) => edit((d) => void ((d.basics as any)[k] = v));
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Full name" value={b.name} onChange={set('name')} placeholder="e.g. Sita Sharma" autoComplete="name" />
        <Field label="Professional title" value={b.headline} onChange={set('headline')} placeholder="e.g. Staff Nurse | Registered Nurse" />
        <Field label="Email" type="email" value={b.email} onChange={set('email')} placeholder="name@gmail.com" autoComplete="email" />
        <Field label="Phone" type="tel" value={b.phone} onChange={set('phone')} placeholder="+977 98XXXXXXXX" autoComplete="tel" />
        <Field label="Location" value={b.location} onChange={set('location')} placeholder="City, Country" />
        <Field label="LinkedIn" value={b.linkedin} onChange={set('linkedin')} placeholder="linkedin.com/in/your-name" />
        <Field label="Website / portfolio" value={b.website} onChange={set('website')} placeholder="yourname.com" />
        <Field label="GitHub" value={b.github} onChange={set('github')} placeholder="github.com/username (optional)" />
      </div>
      <PhotoField data={data} edit={edit} />
      <p className="text-[11px] text-slate-400">Contact details stay in the main body of the page (not a header/footer) so every ATS can read them.</p>
    </div>
  );
}

/** Center-crops and shrinks a picture to a 360px JPEG data URL in the browser. */
async function toPhotoDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image.'));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    // Portraits usually have the face in the upper part: bias the crop up.
    const sy = Math.max(0, (img.naturalHeight - side) * 0.3);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not process the image.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 360, 360);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, 360, 360);
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PhotoField({ data, edit }: { data: ResumeData; edit: Edit }) {
  const [error, setError] = useState<string | null>(null);
  const photo = data.basics.photo;
  const tpl = getTemplate(data.settings.template);
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-start gap-3">
      <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-slate-400">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="Your CV photo" className="w-full h-full object-cover" /> : 'No photo'}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Photo (optional)</div>
        <p className="text-[11px] text-slate-500 leading-snug">
          Common in Nepal, the Gulf and much of Europe; usually left off in the UK, US and Canada. Shown on the Horizon and Aurora templates.
          {photo && !tpl.photo ? ' The current template has no photo slot.' : ''}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-indigo-400">
            {photo ? 'Replace' : 'Upload photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setError(null);
                if (file.size > 15 * 1024 * 1024) return setError('Please choose an image under 15 MB.');
                try {
                  const dataUrl = await toPhotoDataUrl(file);
                  edit((d) => {
                    d.basics.photo = dataUrl;
                    d.settings.showPhoto = true;
                  });
                } catch (err: any) {
                  setError(err?.message || 'Could not use that image.');
                }
              }}
            />
          </label>
          {photo ? (
            <>
              <Toggle
                checked={data.settings.showPhoto}
                onChange={(v) => edit((d) => void (d.settings.showPhoto = v))}
                label="Show on CV"
              />
              <button type="button" className="text-xs text-rose-600 hover:underline" onClick={() => edit((d) => void ((d.basics.photo = ''), (d.settings.showPhoto = false)))}>
                Remove
              </button>
            </>
          ) : null}
        </div>
        {error ? <p className="text-[11px] text-rose-600">{error}</p> : null}
      </div>
    </div>
  );
}

export function SummaryEditor({ data, edit, ai }: { data: ResumeData; edit: Edit; ai: AiHooks }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ summary: string; warnings: string[] } | null>(null);
  const words = data.basics.summary.trim() ? data.basics.summary.trim().split(/\s+/).length : 0;
  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await ai.run('summary', { data });
      if (r?.summary) setSuggestion({ summary: r.summary, warnings: r.warnings ?? [] });
    } catch (e: any) {
      setError(e?.message || 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-2">
      <TextAreaField
        label="Professional summary (3–4 lines)"
        value={data.basics.summary}
        onChange={(v) => edit((d) => void (d.basics.summary = v))}
        minRows={4}
        placeholder="Who you are, years of experience, your strongest skills and one proof of impact. Example: Registered nurse with 4 years of ICU experience…"
        action={
          <AiButton ai={ai} onClick={run} loading={loading}>
            {data.basics.summary.trim() ? 'Improve' : 'Write for me'}
          </AiButton>
        }
        hint={
          <span className={words > 0 && (words < 35 || words > 100) ? 'text-amber-600' : ''}>
            {words} words · aim for 40–90 words
          </span>
        }
      />
      {error && <Notice tone="error" onClose={() => setError(null)}>{error}</Notice>}
      {suggestion && (
        <Suggestion
          title="Suggested summary"
          lines={[suggestion.summary]}
          warnings={suggestion.warnings}
          onAccept={() => {
            edit((d) => void (d.basics.summary = suggestion.summary));
            setSuggestion(null);
          }}
          onDiscard={() => setSuggestion(null)}
        />
      )}
    </div>
  );
}

// ─── Experience ──────────────────────────────────────────────────────────────

function DatesRow({
  start,
  end,
  current,
  onStart,
  onEnd,
  onCurrent,
  currentLabel = 'I currently work here',
}: {
  start: string;
  end: string;
  current?: boolean;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
  onCurrent?: (v: boolean) => void;
  currentLabel?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date" value={start} onChange={onStart} placeholder="Jan 2022" />
        {current ? (
          <div>
            <span className={labelCls}>End date</span>
            <div className={`${inputCls} text-slate-400`}>Present</div>
          </div>
        ) : (
          <Field label="End date" value={end} onChange={onEnd} placeholder="Mar 2024" />
        )}
      </div>
      {onCurrent && <Toggle checked={!!current} onChange={onCurrent} label={currentLabel} />}
    </div>
  );
}

export function ExperienceEditor({ data, edit, ai }: { data: ResumeData; edit: Edit; ai: AiHooks }) {
  const open = useOpen(data.experience[0]?.id ?? null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [suggest, setSuggest] = useState<Record<string, { bullets: string[]; warnings: string[] }>>({});

  const rewrite = async (id: string) => {
    const x = data.experience.find((e) => e.id === id);
    if (!x) return;
    setLoadingId(id);
    setErrors((e) => ({ ...e, [id]: '' }));
    try {
      const r = await ai.run('bullets', {
        role: { title: x.title, company: x.company, current: x.current, bullets: cleanLines(x.bullets) },
        context: data.basics.headline,
      });
      if (Array.isArray(r?.bullets) && r.bullets.length) setSuggest((s) => ({ ...s, [id]: { bullets: r.bullets, warnings: r.warnings ?? [] } }));
    } catch (e: any) {
      setErrors((er) => ({ ...er, [id]: e?.message || 'AI request failed.' }));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      {data.experience.map((x, i) => (
        <ItemCard
          key={x.id}
          title={x.title || x.company || 'New position'}
          subtitle={[x.company && x.title ? x.company : '', dateRange(x.startDate, x.endDate, x.current)].filter(Boolean).join(' · ')}
          open={open.isOpen(x.id)}
          onToggle={() => open.toggle(x.id)}
          onRemove={() => edit((d) => void d.experience.splice(i, 1))}
          onUp={i > 0 ? () => edit((d) => move(d.experience, i, -1)) : undefined}
          onDown={i < data.experience.length - 1 ? () => edit((d) => move(d.experience, i, 1)) : undefined}
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Job title" value={x.title} onChange={(v) => edit((d) => void (d.experience[i].title = v))} placeholder="e.g. Staff Nurse" />
            <Field label="Employer" value={x.company} onChange={(v) => edit((d) => void (d.experience[i].company = v))} placeholder="e.g. Grande International Hospital" />
          </div>
          <Field label="Location" value={x.location} onChange={(v) => edit((d) => void (d.experience[i].location = v))} placeholder="City, Country" />
          <DatesRow
            start={x.startDate}
            end={x.endDate}
            current={x.current}
            onStart={(v) => edit((d) => void (d.experience[i].startDate = v))}
            onEnd={(v) => edit((d) => void (d.experience[i].endDate = v))}
            onCurrent={(v) => edit((d) => void (d.experience[i].current = v))}
          />
          <BulletsField
            bullets={x.bullets}
            onChange={(b) => edit((d) => void (d.experience[i].bullets = b))}
            placeholder={'Managed care for 12–15 ICU patients per shift\nReduced medication errors by 30% by introducing a double-check system\nTrained 6 new nurses on ICU protocols'}
            action={
              <AiButton ai={ai} onClick={() => rewrite(x.id)} loading={loadingId === x.id}>
                {cleanLines(x.bullets).length ? 'Rewrite bullets' : 'Suggest bullets'}
              </AiButton>
            }
            hint={<BulletTips bullets={x.bullets} />}
          />
          {errors[x.id] && <Notice tone="error">{errors[x.id]}</Notice>}
          {suggest[x.id] && (
            <Suggestion
              title="Suggested bullets"
              lines={suggest[x.id].bullets}
              warnings={suggest[x.id].warnings}
              onAccept={() => {
                const s = suggest[x.id];
                edit((d) => {
                  const it = d.experience.find((e) => e.id === x.id);
                  if (it) it.bullets = s.bullets;
                });
                setSuggest(({ [x.id]: _, ...rest }) => rest);
              }}
              onDiscard={() => setSuggest(({ [x.id]: _, ...rest }) => rest)}
            />
          )}
        </ItemCard>
      ))}
      <AddButton
        onClick={() => {
          const item = emptyExperience();
          edit((d) => void d.experience.push(item));
          open.set(item.id);
        }}
      >
        Add position
      </AddButton>
    </div>
  );
}

// ─── Education ───────────────────────────────────────────────────────────────

export function EducationEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  const open = useOpen(data.education[0]?.id ?? null);
  return (
    <div className="space-y-2.5">
      {data.education.map((x, i) => (
        <ItemCard
          key={x.id}
          title={x.degree || x.school || 'New education'}
          subtitle={[x.degree ? x.school : '', dateRange(x.startDate, x.endDate)].filter(Boolean).join(' · ')}
          open={open.isOpen(x.id)}
          onToggle={() => open.toggle(x.id)}
          onRemove={() => edit((d) => void d.education.splice(i, 1))}
          onUp={i > 0 ? () => edit((d) => move(d.education, i, -1)) : undefined}
          onDown={i < data.education.length - 1 ? () => edit((d) => move(d.education, i, 1)) : undefined}
        >
          <Field label="Degree / qualification" value={x.degree} onChange={(v) => edit((d) => void (d.education[i].degree = v))} placeholder="e.g. Bachelor of Business Studies (BBS)" />
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="School / university" value={x.school} onChange={(v) => edit((d) => void (d.education[i].school = v))} placeholder="e.g. Tribhuvan University" />
            <Field label="Location" value={x.location} onChange={(v) => edit((d) => void (d.education[i].location = v))} placeholder="City, Country" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Start" value={x.startDate} onChange={(v) => edit((d) => void (d.education[i].startDate = v))} placeholder="2019" />
            <Field label="End / expected" value={x.endDate} onChange={(v) => edit((d) => void (d.education[i].endDate = v))} placeholder="2023" />
            <Field label="Grade / GPA" value={x.grade} onChange={(v) => edit((d) => void (d.education[i].grade = v))} placeholder="3.6 CGPA / 78%" />
          </div>
          <BulletsField
            label="Details (optional, one per line)"
            bullets={x.bullets}
            onChange={(b) => edit((d) => void (d.education[i].bullets = b))}
            placeholder={'Thesis: …\nRelevant courses: …\nDean’s list 2022'}
          />
        </ItemCard>
      ))}
      <AddButton
        onClick={() => {
          const item = emptyEducation();
          edit((d) => void d.education.push(item));
          open.set(item.id);
        }}
      >
        Add education
      </AddButton>
    </div>
  );
}

// ─── Skills ──────────────────────────────────────────────────────────────────

export function SkillsEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  return (
    <div className="space-y-2.5">
      {data.skills.map((g, i) => (
        <div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-[#0b0d12]/60">
          <div className="flex items-end gap-2">
            <label className="flex-1">
              <span className={labelCls}>Category (optional)</span>
              <input className={inputCls} value={g.name} placeholder="e.g. Technical, Software, Clinical, Soft skills" onChange={(e) => edit((d) => void (d.skills[i].name = e.target.value))} />
            </label>
            <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.skills.splice(i, 1))} title="Remove group">
              <X className="w-3.5 h-3.5" />
            </Btn>
          </div>
          <label className="block">
            <span className={labelCls}>Skills (comma separated)</span>
            <CommaListInput items={g.items} onChange={(items) => edit((d) => void (d.skills[i].items = items))} placeholder="Excel, Tally ERP, VAT filing, Financial reporting" />
          </label>
        </div>
      ))}
      <AddButton onClick={() => edit((d) => void d.skills.push(emptySkillGroup()))}>Add skill group</AddButton>
      <p className="text-[11px] text-slate-400">Use the exact skill names from job adverts (e.g. &quot;Microsoft Excel&quot;, &quot;Customer Service&quot;). ATS match on those words.</p>
    </div>
  );
}

// ─── Projects ────────────────────────────────────────────────────────────────

export function ProjectsEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  const open = useOpen(data.projects[0]?.id ?? null);
  return (
    <div className="space-y-2.5">
      {data.projects.map((p, i) => (
        <ItemCard
          key={p.id}
          title={p.name || 'New project'}
          subtitle={p.tech}
          open={open.isOpen(p.id)}
          onToggle={() => open.toggle(p.id)}
          onRemove={() => edit((d) => void d.projects.splice(i, 1))}
          onUp={i > 0 ? () => edit((d) => move(d.projects, i, -1)) : undefined}
          onDown={i < data.projects.length - 1 ? () => edit((d) => move(d.projects, i, 1)) : undefined}
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Project name" value={p.name} onChange={(v) => edit((d) => void (d.projects[i].name = v))} />
            <Field label="Your role (optional)" value={p.role} onChange={(v) => edit((d) => void (d.projects[i].role = v))} placeholder="Team lead" />
            <Field label="Tools / technologies" value={p.tech} onChange={(v) => edit((d) => void (d.projects[i].tech = v))} placeholder="React, Node.js, MySQL" />
            <Field label="Link (optional)" value={p.url} onChange={(v) => edit((d) => void (d.projects[i].url = v))} placeholder="github.com/you/project" />
            <Field label="Start" value={p.startDate} onChange={(v) => edit((d) => void (d.projects[i].startDate = v))} placeholder="Jan 2024" />
            <Field label="End" value={p.endDate} onChange={(v) => edit((d) => void (d.projects[i].endDate = v))} placeholder="Apr 2024" />
          </div>
          <TextAreaField label="Short description" value={p.description} minRows={2} onChange={(v) => edit((d) => void (d.projects[i].description = v))} />
          <BulletsField label="Highlights (one per line)" bullets={p.bullets} onChange={(b) => edit((d) => void (d.projects[i].bullets = b))} />
        </ItemCard>
      ))}
      <AddButton
        onClick={() => {
          const item = emptyProject();
          edit((d) => void d.projects.push(item));
          open.set(item.id);
        }}
      >
        Add project
      </AddButton>
    </div>
  );
}

// ─── Simple lists ────────────────────────────────────────────────────────────

export function CertificationsEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  return (
    <div className="space-y-2.5">
      {data.certifications.map((c, i) => (
        <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/60 dark:bg-[#0b0d12]/60">
          <div className="grid sm:grid-cols-[2fr_1.4fr_1fr_auto] gap-2 items-end">
            <Field label="Certification" value={c.name} onChange={(v) => edit((d) => void (d.certifications[i].name = v))} placeholder="e.g. Basic Life Support (BLS)" />
            <Field label="Issuer" value={c.issuer} onChange={(v) => edit((d) => void (d.certifications[i].issuer = v))} placeholder="e.g. AHA" />
            <Field label="Date" value={c.date} onChange={(v) => edit((d) => void (d.certifications[i].date = v))} placeholder="2024" />
            <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.certifications.splice(i, 1))} title="Remove">
              <X className="w-3.5 h-3.5" />
            </Btn>
          </div>
        </div>
      ))}
      <AddButton onClick={() => edit((d) => void d.certifications.push(emptyCertification()))}>Add certification / training</AddButton>
    </div>
  );
}

export function AwardsEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  return (
    <div className="space-y-2.5">
      {data.awards.map((a, i) => (
        <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-[#0b0d12]/60">
          <div className="grid sm:grid-cols-[2fr_1.4fr_1fr_auto] gap-2 items-end">
            <Field label="Award / achievement" value={a.title} onChange={(v) => edit((d) => void (d.awards[i].title = v))} />
            <Field label="Given by" value={a.issuer} onChange={(v) => edit((d) => void (d.awards[i].issuer = v))} />
            <Field label="Date" value={a.date} onChange={(v) => edit((d) => void (d.awards[i].date = v))} placeholder="2023" />
            <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.awards.splice(i, 1))} title="Remove">
              <X className="w-3.5 h-3.5" />
            </Btn>
          </div>
          <Field label="One-line description (optional)" value={a.description} onChange={(v) => edit((d) => void (d.awards[i].description = v))} />
        </div>
      ))}
      <AddButton onClick={() => edit((d) => void d.awards.push(emptyAward()))}>Add award</AddButton>
    </div>
  );
}

const LEVELS = ['Native', 'Fluent', 'Professional', 'Intermediate', 'Basic'];

export function LanguagesEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  return (
    <div className="space-y-2">
      {data.languages.map((l, i) => (
        <div key={l.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
          <Field label="Language" value={l.name} onChange={(v) => edit((d) => void (d.languages[i].name = v))} placeholder="English" />
          <label>
            <span className={labelCls}>Level</span>
            <input className={inputCls} list="cv-language-levels" value={l.level} onChange={(e) => edit((d) => void (d.languages[i].level = e.target.value))} placeholder="Fluent / IELTS 7.5" />
          </label>
          <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.languages.splice(i, 1))} title="Remove">
            <X className="w-3.5 h-3.5" />
          </Btn>
        </div>
      ))}
      <datalist id="cv-language-levels">
        {LEVELS.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <AddButton onClick={() => edit((d) => void d.languages.push(emptyLanguage()))}>Add language</AddButton>
    </div>
  );
}

const DETAIL_PRESETS = ['Date of Birth', 'Nationality', 'Gender', 'Marital Status', 'Permanent Address', 'Passport Number', 'Driving Licence', 'Visa Status'];

export function PersonalEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  const existing = new Set(data.basics.details.map((d) => d.label.toLowerCase()));
  return (
    <div className="space-y-2">
      <Notice tone="info">Common in Nepal, India and Gulf CVs. Leave this section hidden for UK, US, Canadian and Australian applications, where personal details are not expected.</Notice>
      {data.basics.details.map((x, i) => (
        <div key={x.id} className="grid grid-cols-[1fr_1.4fr_auto] gap-2 items-end">
          <Field label="Label" value={x.label} onChange={(v) => edit((d) => void (d.basics.details[i].label = v))} />
          <Field label="Value" value={x.value} onChange={(v) => edit((d) => void (d.basics.details[i].value = v))} />
          <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.basics.details.splice(i, 1))} title="Remove">
            <X className="w-3.5 h-3.5" />
          </Btn>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {DETAIL_PRESETS.filter((p) => !existing.has(p.toLowerCase())).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => edit((d) => void d.basics.details.push(emptyDetail(p)))}
            className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600"
          >
            + {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => edit((d) => void d.basics.details.push(emptyDetail()))}
          className="rounded-full border border-dashed border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600"
        >
          + Other
        </button>
      </div>
    </div>
  );
}

export function ReferencesEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  return (
    <div className="space-y-2.5">
      <Toggle
        checked={data.settings.referencesOnRequest}
        onChange={(v) => edit((d) => void (d.settings.referencesOnRequest = v))}
        label={<>Just write &ldquo;Available upon request&rdquo;</>}
      />
      {!data.settings.referencesOnRequest && (
        <>
          {data.references.map((r, i) => (
            <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-[#0b0d12]/60">
              <div className="grid sm:grid-cols-2 gap-2">
                <Field label="Name" value={r.name} onChange={(v) => edit((d) => void (d.references[i].name = v))} placeholder="Dr. Ram Sharma" />
                <Field label="Position" value={r.title} onChange={(v) => edit((d) => void (d.references[i].title = v))} placeholder="Head of Department" />
                <Field label="Organisation" value={r.organization} onChange={(v) => edit((d) => void (d.references[i].organization = v))} />
                <Field label="Email" value={r.email} onChange={(v) => edit((d) => void (d.references[i].email = v))} />
                <Field label="Phone" value={r.phone} onChange={(v) => edit((d) => void (d.references[i].phone = v))} />
              </div>
              <Btn size="sm" variant="danger" onClick={() => edit((d) => void d.references.splice(i, 1))}>
                <X className="w-3.5 h-3.5" /> Remove reference
              </Btn>
            </div>
          ))}
          <AddButton onClick={() => edit((d) => void d.references.push(emptyReference()))}>Add reference</AddButton>
        </>
      )}
    </div>
  );
}

export function DeclarationEditor({ data, edit }: { data: ResumeData; edit: Edit }) {
  const dcl = data.declaration;
  return (
    <div className="space-y-3">
      <TextAreaField label="Declaration text" value={dcl.text} minRows={2} onChange={(v) => edit((d) => void (d.declaration.text = v))} placeholder={DEFAULT_DECLARATION_TEXT} />
      <div className="grid grid-cols-3 gap-2">
        <Field label="Place" value={dcl.place} onChange={(v) => edit((d) => void (d.declaration.place = v))} placeholder="Kathmandu" />
        <Field label="Date" value={dcl.date} onChange={(v) => edit((d) => void (d.declaration.date = v))} placeholder="Dec 2026" />
        <Field label="Signature name" value={dcl.signature} onChange={(v) => edit((d) => void (d.declaration.signature = v))} placeholder={data.basics.name || 'Your name'} />
      </div>
    </div>
  );
}

export function CustomSectionEditor({ data, edit, id }: { data: ResumeData; edit: Edit; id: string }) {
  const si = data.customSections.findIndex((c) => c.id === id);
  const cs = data.customSections[si];
  const open = useOpen(cs?.items[0]?.id ?? null);
  if (!cs) return null;
  return (
    <div className="space-y-2.5">
      <Field label="Section heading" value={cs.title} onChange={(v) => edit((d) => void (d.customSections[si].title = v))} placeholder="e.g. Volunteer Experience, Publications, Training" />
      {cs.items.map((it, i) => (
        <ItemCard
          key={it.id}
          title={it.heading || 'New entry'}
          subtitle={[it.subheading, it.date].filter(Boolean).join(' · ')}
          open={open.isOpen(it.id)}
          onToggle={() => open.toggle(it.id)}
          onRemove={() => edit((d) => void d.customSections[si].items.splice(i, 1))}
          onUp={i > 0 ? () => edit((d) => move(d.customSections[si].items, i, -1)) : undefined}
          onDown={i < cs.items.length - 1 ? () => edit((d) => move(d.customSections[si].items, i, 1)) : undefined}
        >
          <div className="grid sm:grid-cols-2 gap-2">
            <Field label="Heading" value={it.heading} onChange={(v) => edit((d) => void (d.customSections[si].items[i].heading = v))} />
            <Field label="Sub-heading" value={it.subheading} onChange={(v) => edit((d) => void (d.customSections[si].items[i].subheading = v))} />
          </div>
          <Field label="Date" value={it.date} onChange={(v) => edit((d) => void (d.customSections[si].items[i].date = v))} />
          <BulletsField label="Details (one per line)" bullets={it.bullets} onChange={(b) => edit((d) => void (d.customSections[si].items[i].bullets = b))} />
        </ItemCard>
      ))}
      <div className="flex gap-2">
        <AddButton
          onClick={() => {
            const item = emptyCustomItem();
            edit((d) => void d.customSections[si].items.push(item));
            open.set(item.id);
          }}
        >
          Add entry
        </AddButton>
      </div>
      <Btn
        size="sm"
        variant="danger"
        onClick={() =>
          edit((d) => {
            d.customSections.splice(si, 1);
            d.settings.sectionOrder = d.settings.sectionOrder.filter((k) => k !== `custom:${id}`);
          })
        }
      >
        Delete this section
      </Btn>
    </div>
  );
}

export function sectionEditor(key: SectionKey, props: { data: ResumeData; edit: Edit; ai: AiHooks }) {
  if (key.startsWith('custom:')) return <CustomSectionEditor data={props.data} edit={props.edit} id={key.slice(7)} />;
  switch (key as BuiltInSectionKey) {
    case 'summary':
      return <SummaryEditor {...props} />;
    case 'experience':
      return <ExperienceEditor {...props} />;
    case 'education':
      return <EducationEditor data={props.data} edit={props.edit} />;
    case 'skills':
      return <SkillsEditor data={props.data} edit={props.edit} />;
    case 'projects':
      return <ProjectsEditor data={props.data} edit={props.edit} />;
    case 'certifications':
      return <CertificationsEditor data={props.data} edit={props.edit} />;
    case 'awards':
      return <AwardsEditor data={props.data} edit={props.edit} />;
    case 'languages':
      return <LanguagesEditor data={props.data} edit={props.edit} />;
    case 'personal':
      return <PersonalEditor data={props.data} edit={props.edit} />;
    case 'references':
      return <ReferencesEditor data={props.data} edit={props.edit} />;
    case 'declaration':
      return <DeclarationEditor data={props.data} edit={props.edit} />;
    default:
      return null;
  }
}
