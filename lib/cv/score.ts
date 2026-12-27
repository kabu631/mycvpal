/**
 * Deterministic CV quality & ATS-readiness checker. Runs instantly in the
 * browser with no AI cost, so it is available on every plan.
 */
import { ResumeData, cleanLines } from './schema';
import { renderCvText } from './text';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface ScoreCheck {
  id: string;
  label: string;
  status: CheckStatus;
  tip: string;
  weight: number;
}

export interface CvScore {
  score: number;
  grade: 'Excellent' | 'Strong' | 'Good' | 'Needs work';
  checks: ScoreCheck[];
  stats: { words: number; bullets: number; quantified: number; actionStarts: number; skills: number };
}

const ACTION_VERBS = new Set(
  `accelerate achieve act adapt administer advise advocate align analyse analyze architect arrange assemble assess audit author automate boost build calculate campaign champion clarify coach collaborate compile complete compose conceive conduct configure consolidate consult contribute control convert coordinate counsel create cultivate customise customize cut debug decrease define delegate deliver demonstrate deploy design detect develop devise diagnose direct discover document double draft drive earn edit educate eliminate enable encourage engage engineer enhance ensure establish estimate evaluate exceed execute expand expedite facilitate finalise finalize forecast forge formulate found generate govern grow guide halve handle head help identify implement improve increase influence initiate innovate inspect install institute instruct integrate interview introduce investigate launch lead lift maintain manage market maximise maximize mentor merge migrate minimise minimize model moderate modernise modernize monitor motivate navigate negotiate nurture onboard open operate optimise optimize orchestrate organise organize outperform overhaul oversee own partner perform pilot pioneer plan precept prepare present preserve prevent prioritise prioritize process produce program programme promote propose prospect protect prototype provide publish purchase qualify raise rank rebuild recommend reconcile record recruit redesign reduce refactor refine regulate rehabilitate reinforce release remodel render reorganise reorganize repair replace report represent research reshape resolve restore restructure retain revamp review revise revitalise revitalize run save scale schedule screen secure select sell serve service shape simplify solve source spearhead specify sponsor stabilise stabilize standardise standardize steer strengthen structure streamline succeed supervise supply support survey sustain systematise systematize tailor target teach test train transform translate triage triple troubleshoot tutor uncover unify upgrade upsell use validate verify win write`
    .split(/\s+/),
);

const IRREGULAR_PAST: Record<string, string> = {
  led: 'lead', built: 'build', ran: 'run', grew: 'grow', won: 'win', drove: 'drive', oversaw: 'oversee', wrote: 'write',
  sold: 'sell', taught: 'teach', made: 'make', held: 'hold', brought: 'bring', began: 'begin', founded: 'found', cut: 'cut',
  set: 'set', spoke: 'speak', took: 'take', gave: 'give', met: 'meet', overtook: 'overtake', rebuilt: 'rebuild', undertook: 'undertake',
};

const WEAK_PHRASES = [
  'responsible for',
  'duties included',
  'duties include',
  'worked on',
  'helped with',
  'helped to',
  'involved in',
  'tasked with',
  'in charge of',
  'assisted with',
  'various tasks',
  'was part of',
  'etc.',
];

function stem(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (IRREGULAR_PAST[w]) return IRREGULAR_PAST[w];
  if (ACTION_VERBS.has(w)) return w;
  const candidates = [
    w.replace(/ied$/, 'y'),
    w.replace(/ed$/, ''),
    w.replace(/d$/, ''),
    w.replace(/([^aeiou])\1ed$/, '$1'),
    w.replace(/ies$/, 'y'),
    w.replace(/es$/, ''),
    w.replace(/s$/, ''),
    w.replace(/ing$/, ''),
    w.replace(/ing$/, 'e'),
  ];
  return candidates.find((c) => ACTION_VERBS.has(c)) ?? w;
}

export function startsWithActionVerb(bullet: string): boolean {
  const first = bullet.trim().split(/\s+/)[0] || '';
  return ACTION_VERBS.has(stem(first));
}

const NUMBER_RE = /(\d|%|\$|£|€|₹|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred|thousand|million|billion|lakh|crore|double|triple|half)\b)/i;
const PRONOUN_RE = /\b(I|me|my|mine|myself)\b/;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function scoreCv(data: ResumeData): CvScore {
  const b = data.basics;
  const checks: ScoreCheck[] = [];
  const add = (id: string, label: string, weight: number, status: CheckStatus, tip: string) => checks.push({ id, label, weight, status, tip });

  const roles = data.experience.filter((x) => x.title.trim() || x.company.trim());
  const allBullets = [
    ...roles.flatMap((x) => cleanLines(x.bullets)),
    ...data.projects.flatMap((p) => cleanLines(p.bullets)),
  ];
  const quantified = allBullets.filter((l) => NUMBER_RE.test(l)).length;
  const actionStarts = allBullets.filter(startsWithActionVerb).length;
  const skills = data.skills.flatMap((g) => g.items).filter((s) => s.trim()).length;
  const totalWords = words(renderCvText(data));
  const hasEducation = data.education.some((x) => x.degree.trim() || x.school.trim());

  // 1. Contact details
  const missingContact = [!b.name.trim() && 'name', !b.email.trim() && 'email', !b.phone.trim() && 'phone', !b.location.trim() && 'location'].filter(Boolean) as string[];
  add(
    'contact',
    'Contact details',
    10,
    !b.name.trim() || !b.email.trim() ? 'fail' : missingContact.length ? 'warn' : 'pass',
    missingContact.length ? `Add your ${missingContact.join(', ')} — recruiters and ATS need them to reach you.` : 'Name, email, phone and location are all present.',
  );

  // 2. Headline
  add('headline', 'Target job title', 4, b.headline.trim() ? 'pass' : 'warn', b.headline.trim() ? 'A clear headline tells the recruiter what role you want.' : 'Add a headline with your target job title (e.g. "Senior Accountant") — ATS match it against the job title.');

  // 3. Online presence
  add('links', 'LinkedIn / portfolio', 3, b.linkedin.trim() || b.website.trim() || b.github.trim() ? 'pass' : 'warn', b.linkedin.trim() || b.website.trim() || b.github.trim() ? 'Profile link included.' : 'Add your LinkedIn URL — most recruiters check it.');

  // 4. Summary
  const sw = words(b.summary);
  add(
    'summary',
    'Professional summary',
    10,
    sw === 0 ? 'fail' : sw < 25 ? 'warn' : sw > 120 ? 'warn' : 'pass',
    sw === 0
      ? 'Add a 3–4 sentence summary: who you are, years of experience, top skills and one standout achievement.'
      : sw < 25
        ? `Your summary is short (${sw} words). Aim for 40–90 words.`
        : sw > 120
          ? `Your summary is long (${sw} words). Trim to 40–90 words so it is read in 6 seconds.`
          : `Good length (${sw} words).`,
  );

  // 5. Experience
  add(
    'experience',
    'Work experience',
    10,
    roles.length ? 'pass' : hasEducation && data.projects.length ? 'warn' : 'fail',
    roles.length ? `${roles.length} role${roles.length > 1 ? 's' : ''} listed.` : 'Add work experience, internships or volunteering. Fresh graduates: add projects and internships.',
  );

  // 6. Bullets per role
  const thin = roles.filter((x) => cleanLines(x.bullets).length < 2);
  const heavy = roles.filter((x) => cleanLines(x.bullets).length > 7);
  add(
    'bullets',
    'Achievements per role',
    8,
    !roles.length ? 'warn' : thin.length ? 'warn' : heavy.length ? 'warn' : 'pass',
    !roles.length
      ? 'Add 3–5 achievement bullets for each role.'
      : thin.length
        ? `Add more bullets to: ${thin.map((x) => x.title || x.company).join(', ')} (aim for 3–5).`
        : heavy.length
          ? `Too many bullets in: ${heavy.map((x) => x.title || x.company).join(', ')}. Keep the 5–6 strongest.`
          : 'Every role has a healthy number of bullets.',
  );

  // 7. Action verbs
  const avPct = allBullets.length ? actionStarts / allBullets.length : 0;
  add(
    'verbs',
    'Strong action verbs',
    10,
    !allBullets.length ? 'warn' : avPct >= 0.7 ? 'pass' : avPct >= 0.4 ? 'warn' : 'fail',
    !allBullets.length
      ? 'Start each bullet with an action verb (Led, Built, Increased, Reduced…).'
      : avPct >= 0.7
        ? `${Math.round(avPct * 100)}% of bullets open with an action verb.`
        : `Only ${Math.round(avPct * 100)}% of bullets open with an action verb. Start each with a verb like Led, Delivered, Increased, Reduced.`,
  );

  // 8. Quantified results
  const qPct = allBullets.length ? quantified / allBullets.length : 0;
  add(
    'metrics',
    'Measurable results',
    12,
    !allBullets.length ? 'warn' : qPct >= 0.4 ? 'pass' : qPct >= 0.2 ? 'warn' : 'fail',
    qPct >= 0.4
      ? `${quantified} of ${allBullets.length} bullets include numbers — excellent.`
      : `Only ${quantified} of ${allBullets.length} bullets include numbers. Add real figures: %, money, time saved, team size, customers served.`,
  );

  // 9. Weak phrases
  const allText = [b.summary, ...allBullets].join('\n').toLowerCase();
  const weak = WEAK_PHRASES.filter((p) => allText.includes(p));
  add('weak', 'No weak phrases', 8, weak.length ? 'warn' : 'pass', weak.length ? `Replace “${weak.slice(0, 3).join('”, “')}” with what you achieved.` : 'No passive phrases like “responsible for”.');

  // 10. Pronouns
  const pron = PRONOUN_RE.test([b.summary, ...allBullets].join('\n'));
  add('pronouns', 'No first-person pronouns', 4, pron ? 'warn' : 'pass', pron ? 'Remove “I”, “me” and “my” — CVs are written in implied first person.' : 'Written in professional implied first person.');

  // 11. Bullet length
  const long = allBullets.filter((l) => words(l) > 38).length;
  add('length-bullets', 'Concise bullets', 5, long ? 'warn' : 'pass', long ? `${long} bullet${long > 1 ? 's are' : ' is'} over 38 words. Split or tighten to 1–2 lines.` : 'Bullets are concise.');

  // 12. Dates
  const undated = roles.filter((x) => !x.startDate.trim() || (!x.endDate.trim() && !x.current));
  add('dates', 'Complete dates', 6, undated.length ? 'warn' : 'pass', undated.length ? `Add start and end dates to: ${undated.map((x) => x.title || x.company).join(', ')}.` : 'All roles have dates.');

  // 13. Education
  add('education', 'Education', 6, hasEducation ? 'pass' : 'warn', hasEducation ? 'Education included.' : 'Add your highest qualification.');

  // 14. Skills
  add(
    'skills',
    'Skills section',
    8,
    skills === 0 ? 'fail' : skills < 6 ? 'warn' : skills > 30 ? 'warn' : 'pass',
    skills === 0
      ? 'Add 8–20 skills, including the exact tools and keywords from job ads.'
      : skills < 6
        ? `Only ${skills} skills. Add more relevant tools and keywords (aim for 8–20).`
        : skills > 30
          ? `${skills} skills is a lot — keep the 15–25 most relevant to the job.`
          : `${skills} skills listed.`,
  );

  // 15. Overall length
  add(
    'length',
    'Overall length',
    6,
    totalWords < 180 ? 'warn' : totalWords > 1100 ? 'warn' : 'pass',
    totalWords < 180 ? `Your CV is thin (${totalWords} words). Add more detail on achievements.` : totalWords > 1100 ? `Your CV is long (${totalWords} words). Aim for 1–2 pages.` : `${totalWords} words — a good length.`,
  );

  const total = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.reduce((s, c) => s + c.weight * (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  const score = Math.round((got / total) * 100);
  const grade = score >= 90 ? 'Excellent' : score >= 75 ? 'Strong' : score >= 60 ? 'Good' : 'Needs work';

  return { score, grade, checks, stats: { words: totalWords, bullets: allBullets.length, quantified, actionStarts, skills } };
}

// ─── Job-description keyword match ───────────────────────────────────────────

const STOP = new Set(
  `a about above across after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each etc few for from further had has have having he her here hers him his how i if in into is it its itself just least less let like ll made make many may me more most must my no nor not now of off on once only or other our ours out over own per please plus same shall she should so some such than that the their theirs them then there these they this those through to too under until up upon us very via was we well were what when where which while who whom why will with within without would you your yours yourself
  ability able about accordance additional advantage all applicant applicants application apply based benefits best candidate candidates career closely company competitive role roles position positions responsibilities responsibility requirement requirements required preferred desired qualifications qualification skills skill strong excellent good great years year experience experienced work working team teams job jobs opportunity opportunities including include includes new join looking seeking ideal plus must etc environment day days level related relevant using use used within across key knowledge understanding minimum least proven track record ensure ensuring other others various support duties duty successful equal employer salary full time part type based remote hybrid office location week weeks month months please send resume cv cover letter
  hiring hire hires handle handles handling manage manages responsible duties tasks task help helps helping provide provides providing deliver delivers will able ability abilities successful candidate's we're you'll you're our looking wanted needed need needs want wants prefer preferable desirable bonus attractive package offer offers apply applying deadline vacancy vacancies opening openings immediate immediately start asap fast paced dynamic growing leading reputed reputable renowned esteemed organisation organization firm business businesses client clients customer's degree bachelor's master's bachelor master graduate holder candidates' age gender nationality male female build building`.split(
    /\s+/,
  ),
);

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9+#./&-]*[a-z0-9+#]|[a-z0-9]/g) ?? []).map((t) => t.replace(/[./-]+$/, ''));
}

function norm(term: string) {
  return term.replace(/(?<=[a-z]{3})s$/, '');
}

export interface KeywordMatch {
  percent: number;
  matched: string[];
  missing: string[];
}

/** "Himalayan Finance is hiring…" → the employer's own name is not a keyword. */
function employerWords(jd: string): Set<string> {
  const out = new Set<string>();
  const re = /\b((?:[A-Z][\w&.-]*\s){0,4}[A-Z][\w&.-]*)\s+(?:is|are)\s+(?:hiring|looking|seeking|recruiting|inviting)/g;
  for (const m of Array.from(jd.matchAll(re))) for (const w of m[1].toLowerCase().split(/\s+/)) out.add(w);
  for (const m of Array.from(jd.matchAll(/\b(?:[Aa]t|[Jj]oin)\s+([A-Z][\w&.-]*(?:\s[A-Z][\w&.-]*){0,3})\s*(?:,|\.|\s(?:as|is|we|team)\b)/g)))
    for (const w of m[1].trim().toLowerCase().split(/\s+/)) out.add(w);
  return out;
}

export function extractKeywords(jd: string, max = 30): string[] {
  const employer = employerWords(jd);
  const toks = tokens(jd).filter((t) => !employer.has(t) && !/^\d+\+?$/.test(t));
  const freq = new Map<string, number>();
  const bump = (k: string, n = 1) => freq.set(k, (freq.get(k) ?? 0) + n);
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i];
    if (STOP.has(a) || a.length < 2 || /^\d+$/.test(a)) continue;
    bump(a);
    const b = toks[i + 1];
    if (b && !STOP.has(b) && b.length > 1 && !/^\d+$/.test(b)) bump(`${a} ${b}`, 1.6);
  }
  // Capitalised words/acronyms in the original text are usually tools or skills.
  for (const m of jd.match(/\b[A-Z][a-zA-Z0-9+#.]*[a-zA-Z0-9+#]\b|\b[A-Z]{2,}\b/g) ?? []) {
    const k = m.toLowerCase();
    if (!STOP.has(k) && freq.has(k)) bump(k, 0.8);
  }
  const ranked = Array.from(freq.entries())
    .filter(([k, v]) => (k.includes(' ') ? v >= 3.2 : v >= 1))
    .sort((x, y) => y[1] - x[1])
    .map(([k]) => k);
  const chosen: string[] = [];
  for (const k of ranked) {
    if (chosen.length >= max) break;
    if (!k.includes(' ') && chosen.some((c) => c.includes(' ') && c.split(' ').includes(k))) continue;
    if (chosen.some((c) => norm(c) === norm(k))) continue;
    chosen.push(k);
  }
  return chosen;
}

export function keywordMatch(data: ResumeData, jd: string): KeywordMatch {
  const kws = extractKeywords(jd);
  if (!kws.length) return { percent: 0, matched: [], missing: [] };
  const cv = ' ' + tokens(renderCvText(data)).map(norm).join(' ') + ' ';
  const matched: string[] = [];
  const missing: string[] = [];
  for (const k of kws) {
    const needle = ' ' + k.split(' ').map(norm).join(' ') + ' ';
    (cv.includes(needle) ? matched : missing).push(k);
  }
  return { percent: Math.round((matched.length / kws.length) * 100), matched, missing };
}
