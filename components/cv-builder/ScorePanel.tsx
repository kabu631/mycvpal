'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, XCircle, Sparkles, Target, Check, AlertTriangle } from 'lucide-react';
import { ResumeData, emptySkillGroup } from '@/lib/cv/schema';
import { scoreCv, keywordMatch } from '@/lib/cv/score';
import type { Edit } from './sections';
import { AutoTextArea, Btn, Notice, ProBadge } from './ui';

interface TailorResult {
  headline: string;
  summary: string;
  experience: { id: string; bullets: string[] }[];
  skillsToAdd: string[];
  missingKeywords: string[];
  warnings: string[];
}

function Ring({ value }: { value: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = value >= 85 ? '#059669' : value >= 70 ? '#4f46e5' : value >= 50 ? '#d97706' : '#e11d48';
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" className="shrink-0" role="img" aria-label={`Score ${value} out of 100`}>
      <circle cx="44" cy="44" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-100 dark:text-slate-800" />
      <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 44 44)" />
      <text x="44" y="50" textAnchor="middle" fontSize="20" fontWeight="800" fill={color}>
        {value}
      </text>
    </svg>
  );
}

export default function ScorePanel({
  data,
  edit,
  jd,
  setJd,
  aiEnabled,
  isPro,
  onLocked,
  runTailor,
  snapshot,
}: {
  data: ResumeData;
  edit: Edit;
  jd: string;
  setJd: (v: string) => void;
  aiEnabled: boolean;
  isPro: boolean;
  onLocked: () => void;
  runTailor: (jd: string) => Promise<TailorResult>;
  snapshot: () => void;
}) {
  const score = useMemo(() => scoreCv(data), [data]);
  const match = useMemo(() => (jd.trim().length > 60 ? keywordMatch(data, jd) : null), [data, jd]);
  const [tailor, setTailor] = useState<TailorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<Record<string, boolean>>({});

  const order = { fail: 0, warn: 1, pass: 2 } as const;
  const checks = [...score.checks].sort((a, b) => order[a.status] - order[b.status] || b.weight - a.weight);

  const addSkill = (skill: string) =>
    edit((d) => {
      if (!d.skills.length) d.skills.push(emptySkillGroup());
      const g = d.skills[0];
      if (!g.items.some((x) => x.toLowerCase() === skill.toLowerCase())) g.items.push(skill);
    });

  const doTailor = async () => {
    if (!aiEnabled) return onLocked();
    setLoading(true);
    setError(null);
    setApplied({});
    try {
      setTailor(await runTailor(jd));
    } catch (e: any) {
      setError(e?.message || 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  const roleName = (id: string) => {
    const x = data.experience.find((e) => e.id === id);
    return x ? [x.title, x.company].filter(Boolean).join(' — ') : 'Role';
  };

  return (
    <div className="space-y-7">
      <section className="flex items-center gap-4">
        <Ring value={score.score} />
        <div>
          <div className="text-lg font-extrabold text-slate-800 dark:text-white">{score.grade}</div>
          <p className="text-xs text-slate-500 leading-relaxed">
            CV quality &amp; ATS-readiness score. {score.stats.words} words · {score.stats.bullets} bullets · {score.stats.quantified} with numbers · {score.stats.skills} skills.
          </p>
        </div>
      </section>

      <section className="space-y-1.5">
        {checks.map((c) => (
          <div key={c.id} className="flex gap-2.5 rounded-lg px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-900/50">
            {c.status === 'pass' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            ) : c.status === 'warn' ? (
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{c.label}</div>
              {c.status !== 'pass' && c.tip && <div className="text-[11px] text-slate-500 leading-relaxed">{c.tip}</div>}
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Match to a job advert</h3>
        </div>
        <p className="text-[11px] text-slate-500">Paste the job description. We check which of its keywords your CV already contains, the same way an ATS does.</p>
        <AutoTextArea value={jd} onChange={setJd} minRows={4} placeholder="Paste the full job description here…" ariaLabel="Job description" />
        {match && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className={`h-full rounded-full ${match.percent >= 70 ? 'bg-emerald-500' : match.percent >= 45 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${match.percent}%` }} />
              </div>
              <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{match.percent}%</span>
            </div>
            {match.missing.length > 0 && (
              <div>
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Missing keywords: click one you genuinely have to add it to your skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {match.missing.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => addSkill(k)}
                      className="rounded-full border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100"
                    >
                      + {k}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {match.matched.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {match.matched.map((k) => (
                  <span key={k} className="rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    ✓ {k}
                  </span>
                ))}
              </div>
            )}
            <div className="pt-1">
              <Btn variant="ai" onClick={doTailor} loading={loading} disabled={jd.trim().length < 80}>
                <Sparkles className="w-4 h-4" /> Tailor my CV to this job {!isPro && <ProBadge className="ml-1" />}
              </Btn>
              <p className="mt-1.5 text-[11px] text-slate-400">AI rewrites your headline, summary and bullets to mirror the advert, using only facts already in your CV. You approve every change.</p>
            </div>
          </div>
        )}
        {error && <Notice tone="error" onClose={() => setError(null)}>{error}</Notice>}
      </section>

      {tailor && (
        <section className="rounded-2xl border border-violet-200 dark:border-violet-500/30 bg-violet-50/50 dark:bg-violet-500/5 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-violet-800 dark:text-violet-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Tailoring suggestions
            </h3>
            <Btn
              size="sm"
              variant="primary"
              onClick={() => {
                snapshot();
                edit((d) => {
                  if (tailor.headline) d.basics.headline = tailor.headline;
                  if (tailor.summary) d.basics.summary = tailor.summary;
                  for (const r of tailor.experience) {
                    const x = d.experience.find((e) => e.id === r.id);
                    if (x && r.bullets.length) x.bullets = r.bullets;
                  }
                });
                setApplied({ all: true });
              }}
            >
              <Check className="w-3.5 h-3.5" /> Apply all
            </Btn>
          </div>
          {tailor.warnings.length > 0 && (
            <div className="flex gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span>Please double-check these figures, they were not in your CV: {tailor.warnings.join(', ')}</span>
            </div>
          )}
          {tailor.headline && (
            <Proposal
              label="Headline"
              done={applied.all || applied.headline}
              onApply={() => {
                edit((d) => void (d.basics.headline = tailor.headline));
                setApplied((a) => ({ ...a, headline: true }));
              }}
            >
              {tailor.headline}
            </Proposal>
          )}
          {tailor.summary && (
            <Proposal
              label="Summary"
              done={applied.all || applied.summary}
              onApply={() => {
                edit((d) => void (d.basics.summary = tailor.summary));
                setApplied((a) => ({ ...a, summary: true }));
              }}
            >
              {tailor.summary}
            </Proposal>
          )}
          {tailor.experience
            .filter((r) => r.bullets.length)
            .map((r) => (
              <Proposal
                key={r.id}
                label={roleName(r.id)}
                done={applied.all || applied[r.id]}
                onApply={() => {
                  edit((d) => {
                    const x = d.experience.find((e) => e.id === r.id);
                    if (x) x.bullets = r.bullets;
                  });
                  setApplied((a) => ({ ...a, [r.id]: true }));
                }}
              >
                <ul className="list-disc pl-4 space-y-0.5">
                  {r.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </Proposal>
            ))}
          {tailor.skillsToAdd.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Skills from your CV worth listing</div>
              <div className="flex flex-wrap gap-1.5">
                {tailor.skillsToAdd.map((k) => (
                  <button key={k} type="button" onClick={() => addSkill(k)} className="rounded-full border border-violet-300 dark:border-violet-500/40 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-100">
                    + {k}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tailor.missingKeywords.length > 0 && (
            <p className="text-[11px] text-slate-500">
              <strong>Gaps the advert asks for:</strong> {tailor.missingKeywords.join(', ')}. Only add these if you really have the experience; mention it in a bullet with evidence.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function Proposal({ label, children, onApply, done }: { label: string; children: React.ReactNode; onApply: () => void; done?: boolean }) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#0f1115] border border-slate-200 dark:border-slate-800 p-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">{label}</div>
        {done ? (
          <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
            <Check className="w-3 h-3" /> Applied
          </span>
        ) : (
          <Btn size="sm" onClick={onApply}>
            Apply
          </Btn>
        )}
      </div>
      <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{children}</div>
    </div>
  );
}
