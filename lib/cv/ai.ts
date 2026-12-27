/**
 * AI CV writer. The model only ever returns structured JSON that is normalised
 * into ResumeData — never markup — so every result renders perfectly.
 *
 * Honesty guard: prompts forbid inventing facts, and `unverifiedFigures` flags
 * any number in the output that does not appear in the user's own input.
 */
import { chatJSON } from '../ai';
import { ResumeData, normalizeResume, cleanLines, toLines, emptyResume } from './schema';

const SCHEMA = `{
  "basics": {
    "name": "", "headline": "", "email": "", "phone": "", "location": "",
    "linkedin": "", "website": "", "github": "", "summary": "",
    "details": [{ "label": "e.g. Date of Birth / Nationality / Permanent Address", "value": "" }]
  },
  "experience": [{ "title": "", "company": "", "location": "", "startDate": "Mon YYYY", "endDate": "Mon YYYY or empty", "current": false, "bullets": [""] }],
  "education": [{ "degree": "", "school": "", "location": "", "startDate": "", "endDate": "", "grade": "e.g. CGPA: 3.6 / 4.0", "bullets": [] }],
  "skills": [{ "name": "category name", "items": [""] }],
  "projects": [{ "name": "", "role": "", "url": "", "tech": "comma separated", "startDate": "", "endDate": "", "description": "", "bullets": [] }],
  "certifications": [{ "name": "", "issuer": "", "date": "" }],
  "awards": [{ "title": "", "issuer": "", "date": "", "description": "" }],
  "languages": [{ "name": "", "level": "Native / Fluent / Professional / Conversational / Basic" }],
  "references": [{ "name": "", "title": "", "organization": "", "email": "", "phone": "" }],
  "customSections": [{ "title": "e.g. Volunteering, Publications, Key Strengths", "items": [{ "heading": "", "subheading": "", "date": "", "bullets": [""] }] }]
}`;

const WRITING_RULES = `WRITING RULES (follow all of them):
1. TRUTH FIRST: Never invent employers, job titles, dates, degrees, grades, certifications, tools, metrics, numbers, awards or achievements. Use only facts present in the candidate's input. You may rephrase, reorganise and tighten. If something is missing, leave the field empty — never write placeholders like "[X%]" or "XYZ Company".
2. Numbers: keep every number the candidate gave and put it early in the bullet. Do NOT add any number, percentage, amount, team size or duration that is not in the input.
3. Bullets: start every bullet with a strong action verb (past tense for past roles, present tense for the current role). Focus on outcomes and scope, not duties. 12–28 words each. No first-person pronouns. Never use "Responsible for", "Duties included", "Worked on", "Helped with".
4. 3–6 bullets per role when the input supports it; fewer if the input has little information. Never pad with generic filler.
5. Summary: 3–4 sentences, 45–85 words: role/identity + years of experience (only if stated or clearly calculable from dates) + core strengths/tools + one standout result from the input. No pronouns, no clichés like "hard-working team player".
6. Skills: group into 2–5 named categories (e.g. "Technical", "Tools & Software", "Business", "Languages & Frameworks", "Interpersonal"). Include tools and skills explicitly mentioned or directly evidenced by described work. 8–24 skills total.
7. Dates: format as "Mon YYYY" (e.g. "Jan 2022") when the month is known, otherwise "YYYY". Use current=true and empty endDate for ongoing roles.
8. Headline: the candidate's target or most recent job title, optionally with a short specialism (e.g. "Senior Accountant · Audit & Tax").
9. Use standard, ATS-friendly wording and spell out acronyms once where helpful. Write in English with consistent spelling.
10. Keep personal details (date of birth, nationality, permanent address) in basics.details only if the candidate provided them.
11. Output ONLY the JSON object — no markdown, no commentary.`;

function targetBlock(targetRole?: string, jobDescription?: string): string {
  const parts: string[] = [];
  if (targetRole?.trim()) parts.push(`TARGET ROLE: ${targetRole.trim().slice(0, 200)}`);
  if (jobDescription?.trim())
    parts.push(
      `TARGET JOB DESCRIPTION (use it to choose emphasis, ordering and wording; mirror its exact terminology ONLY where the candidate genuinely has that skill or experience):\n${jobDescription.trim().slice(0, 7000)}`,
    );
  return parts.join('\n\n');
}

const NUMBER_WORDS: Record<string, string> = {
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', fifteen: '15', twenty: '20', thirty: '30', forty: '40', fifty: '50', hundred: '100',
};
const NUM_RE = /\d[\d,]*(?:\.\d+)?/g;
const cleanNum = (m: string) => m.replace(/,/g, '').replace(/\.0+$/, '');

/** Every number mentioned in a text (digits and simple number words). */
function numberTokens(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.match(NUM_RE) ?? []) out.add(cleanNum(m));
  for (const w of text.toLowerCase().match(/[a-z]+/g) ?? []) if (NUMBER_WORDS[w]) out.add(NUMBER_WORDS[w]);
  return out;
}

/** Numbers in AI output that never appear in the source text (possible hallucinations). */
export function unverifiedFigures(source: string, data: ResumeData): string[] {
  const known = numberTokens(source);
  const texts = [
    data.basics.summary,
    ...data.experience.flatMap((x) => x.bullets),
    ...data.projects.flatMap((p) => [p.description, ...p.bullets]),
    ...data.awards.map((a) => a.description),
  ];
  const flagged = new Set<string>();
  for (const t of texts) {
    for (const m of t.match(/[$£€₹]?\d[\d,]*(?:\.\d+)?\s?(?:%|\+|k\b|m\b|b\b|million|billion|lakh|crore|x\b)?/gi) ?? []) {
      const n = cleanNum((m.match(NUM_RE) ?? [''])[0]);
      if (!n || /^(19|20)\d\d$/.test(n)) continue; // years are checked by dates
      if (!known.has(n)) flagged.add(m.trim());
    }
  }
  return Array.from(flagged).slice(0, 12);
}

/** Merge AI output into the user's current CV, keeping their design settings. */
function withSettings(ai: ResumeData, current?: ResumeData): ResumeData {
  const base = current ?? emptyResume();
  const hidden = new Set(base.settings.hiddenSections);
  if (ai.basics.details.length) hidden.delete('personal');
  if (ai.references.length) hidden.delete('references');
  return {
    ...ai,
    // The photo never goes to the AI, so always carry the user's own one over.
    basics: { ...ai.basics, photo: base.basics.photo },
    title: base.title || ai.title,
    declaration: base.declaration,
    settings: { ...base.settings, hiddenSections: Array.from(hidden) },
  };
}

export async function buildCvFromText(input: {
  text: string;
  targetRole?: string;
  jobDescription?: string;
  current?: ResumeData;
}): Promise<{ data: ResumeData; warnings: string[] }> {
  const system = `You are an elite professional CV writer and ATS optimisation expert who has written thousands of CVs that win interviews at top employers worldwide.
Turn the candidate's raw information (an old CV, LinkedIn text, notes, or a mix) into a polished, ATS-optimised CV.

Return a JSON object with exactly this shape (omit nothing; use empty strings/arrays when unknown):
${SCHEMA}

${WRITING_RULES}`;

  const user = `${targetBlock(input.targetRole, input.jobDescription)}

CANDIDATE'S RAW INFORMATION:
"""
${input.text.slice(0, 20000)}
"""`;

  const raw = await chatJSON({ system, user, maxTokens: 4000, temperature: 0.3 });
  const data = withSettings(normalizeResume(raw), input.current);
  return { data, warnings: unverifiedFigures(input.text, data) };
}

function compactCv(d: ResumeData) {
  return {
    headline: d.basics.headline,
    summary: d.basics.summary,
    experience: d.experience.map((x) => ({ id: x.id, title: x.title, company: x.company, startDate: x.startDate, endDate: x.current ? 'Present' : x.endDate, bullets: cleanLines(x.bullets) })),
    education: d.education.map((x) => ({ degree: x.degree, school: x.school, endDate: x.endDate, grade: x.grade })),
    skills: d.skills.flatMap((g) => g.items),
    projects: d.projects.map((p) => ({ name: p.name, tech: p.tech, description: p.description, bullets: cleanLines(p.bullets) })),
    certifications: d.certifications.map((c) => c.name),
  };
}

export async function improveSummary(input: { data: ResumeData; targetRole?: string; jobDescription?: string }): Promise<{ summary: string; warnings: string[] }> {
  const system = `You are an elite CV writer. Write the professional summary for the CV provided.
${WRITING_RULES}
Return JSON: { "summary": "..." }`;
  const cv = JSON.stringify(compactCv(input.data));
  const user = `${targetBlock(input.targetRole, input.jobDescription)}\n\nCV:\n${cv}`;
  const raw: any = await chatJSON({ system, user, maxTokens: 600, temperature: 0.4 });
  const summary = String(raw?.summary ?? '').trim().slice(0, 1500);
  const check = normalizeResume({ basics: { summary } });
  return { summary, warnings: unverifiedFigures(cv, check) };
}

export async function improveBullets(input: {
  role: { title: string; company: string; bullets: string[]; current?: boolean };
  context?: string;
  targetRole?: string;
  jobDescription?: string;
}): Promise<{ bullets: string[]; warnings: string[] }> {
  const system = `You are an elite CV writer. Rewrite the achievement bullets for ONE role so they are specific, outcome-focused and ATS-friendly.
${WRITING_RULES}
If the original bullets are thin, you may split combined duties into separate bullets, but do not add new facts.
Return JSON: { "bullets": ["...", "..."] }`;
  const roleJson = JSON.stringify({ title: input.role.title, company: input.role.company, current: !!input.role.current, bullets: cleanLines(input.role.bullets) });
  const user = `${targetBlock(input.targetRole, input.jobDescription)}${input.context ? `\n\nCANDIDATE CONTEXT: ${input.context.slice(0, 600)}` : ''}\n\nROLE:\n${roleJson}`;
  const raw: any = await chatJSON({ system, user, maxTokens: 1200, temperature: 0.4 });
  const bullets = toLines(raw?.bullets).slice(0, 8);
  const check = normalizeResume({ experience: [{ bullets }] });
  return { bullets, warnings: unverifiedFigures(roleJson + (input.context ?? ''), check) };
}

export interface TailorResult {
  headline: string;
  summary: string;
  experience: { id: string; bullets: string[] }[];
  skillsToAdd: string[];
  missingKeywords: string[];
  warnings: string[];
}

export async function tailorCv(input: { data: ResumeData; jobDescription: string }): Promise<TailorResult> {
  const system = `You are an elite CV writer and ATS expert. Tailor the candidate's CV to the target job WITHOUT inventing anything.
${WRITING_RULES}

Tasks:
- Rewrite the headline and summary to target this job, using only the candidate's real experience.
- For each experience entry (keep its "id"), rewrite and reorder bullets so the most relevant come first and mirror the job's terminology where the candidate's existing bullets genuinely support it.
- "skillsToAdd": skills/keywords from the job description that the CV text clearly evidences but the skills list does not yet name.
- "missingKeywords": important job keywords the CV does NOT evidence (the candidate should add them only if true). Max 15.

Return JSON: { "headline": "", "summary": "", "experience": [{ "id": "", "bullets": [""] }], "skillsToAdd": [""], "missingKeywords": [""] }`;
  const cv = JSON.stringify(compactCv(input.data));
  const user = `TARGET JOB DESCRIPTION:\n${input.jobDescription.slice(0, 7000)}\n\nCANDIDATE CV:\n${cv}`;
  const raw: any = await chatJSON({ system, user, maxTokens: 3500, temperature: 0.3 });
  const ids = new Set(input.data.experience.map((x) => x.id));
  const experience = (Array.isArray(raw?.experience) ? raw.experience : [])
    .filter((x: any) => x && ids.has(String(x.id)))
    .map((x: any) => ({ id: String(x.id), bullets: toLines(x.bullets).slice(0, 8) }));
  const str = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);
  const list = (v: unknown) => (Array.isArray(v) ? v.map((s) => str(s, 60)).filter(Boolean).slice(0, 15) : []);
  const result = {
    headline: str(raw?.headline, 160),
    summary: str(raw?.summary, 1500),
    experience,
    skillsToAdd: list(raw?.skillsToAdd),
    missingKeywords: list(raw?.missingKeywords),
  };
  const check = normalizeResume({ basics: { summary: result.summary }, experience: experience.map((x: { bullets: string[] }) => ({ bullets: x.bullets })) });
  return { ...result, warnings: unverifiedFigures(cv, check) };
}
