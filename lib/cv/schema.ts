/**
 * myCVpal CV data model.
 *
 * This structured object is the single source of truth for every CV the app
 * produces. The PDF, DOCX, LaTeX and plain-text renderers all read from it, and
 * the AI writer only ever returns data in this shape (never raw markup), so a
 * CV always renders the same way and always compiles.
 */

export type BuiltInSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'languages'
  | 'personal'
  | 'references'
  | 'declaration';

export type SectionKey = BuiltInSectionKey | `custom:${string}`;

export interface DetailItem {
  id: string;
  label: string;
  value: string;
}

export interface Basics {
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  github: string;
  summary: string;
  /** Optional personal details (Date of Birth, Nationality, Permanent Address…). */
  details: DetailItem[];
  /**
   * Optional profile photo as a small JPEG/PNG data URL (resized in the
   * browser to ~360px). Only printed when settings.showPhoto is on and the
   * template has a photo slot.
   */
  photo: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  location: string;
  startDate: string;
  endDate: string;
  grade: string;
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  url: string;
  tech: string;
  startDate: string;
  endDate: string;
  description: string;
  bullets: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url: string;
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  organization: string;
  email: string;
  phone: string;
}

export interface CustomItem {
  id: string;
  heading: string;
  subheading: string;
  date: string;
  bullets: string[];
}

export interface CustomSection {
  id: string;
  title: string;
  items: CustomItem[];
}

export interface Declaration {
  text: string;
  place: string;
  date: string;
  signature: string;
}

export type PaperSize = 'A4' | 'LETTER';

export interface CvSettings {
  template: string;
  accent: string;
  fontScale: number;
  paper: PaperSize;
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
  sectionTitles: Partial<Record<BuiltInSectionKey, string>>;
  referencesOnRequest: boolean;
  /** Print the profile photo (templates with a photo slot only). */
  showPhoto: boolean;
}

export interface ResumeData {
  version: 1;
  title: string;
  basics: Basics;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  awards: AwardItem[];
  languages: LanguageItem[];
  references: ReferenceItem[];
  customSections: CustomSection[];
  declaration: Declaration;
  settings: CvSettings;
}

// ─── Section metadata ────────────────────────────────────────────────────────

/** ATS parsers look for conventional headings, so these are the defaults. */
export const DEFAULT_SECTION_TITLES: Record<BuiltInSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  awards: 'Awards & Achievements',
  languages: 'Languages',
  personal: 'Personal Details',
  references: 'References',
  declaration: 'Declaration',
};

export const DEFAULT_SECTION_ORDER: BuiltInSectionKey[] = [
  'summary',
  'experience',
  'projects',
  'education',
  'skills',
  'certifications',
  'awards',
  'languages',
  'personal',
  'references',
  'declaration',
];

/** Sections hidden by default in a new CV (user can switch them on). */
export const DEFAULT_HIDDEN_SECTIONS: SectionKey[] = ['personal', 'references', 'declaration'];

export const DEFAULT_DECLARATION_TEXT =
  'I hereby declare that the information furnished above is true, complete and correct to the best of my knowledge and belief.';

export const DEFAULT_ACCENT = '#1F3A5F';

// ─── Id helper ───────────────────────────────────────────────────────────────

let idCounter = 0;
export function newId(prefix = 'i'): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ─── Empty factories ─────────────────────────────────────────────────────────

export function emptyExperience(): ExperienceItem {
  return { id: newId('x'), title: '', company: '', location: '', startDate: '', endDate: '', current: false, bullets: [''] };
}
export function emptyEducation(): EducationItem {
  return { id: newId('e'), degree: '', school: '', location: '', startDate: '', endDate: '', grade: '', bullets: [] };
}
export function emptySkillGroup(name = ''): SkillGroup {
  return { id: newId('s'), name, items: [] };
}
export function emptyProject(): ProjectItem {
  return { id: newId('p'), name: '', role: '', url: '', tech: '', startDate: '', endDate: '', description: '', bullets: [] };
}
export function emptyCertification(): CertificationItem {
  return { id: newId('c'), name: '', issuer: '', date: '', url: '' };
}
export function emptyAward(): AwardItem {
  return { id: newId('a'), title: '', issuer: '', date: '', description: '' };
}
export function emptyLanguage(): LanguageItem {
  return { id: newId('l'), name: '', level: '' };
}
export function emptyReference(): ReferenceItem {
  return { id: newId('r'), name: '', title: '', organization: '', email: '', phone: '' };
}
export function emptyCustomItem(): CustomItem {
  return { id: newId('ci'), heading: '', subheading: '', date: '', bullets: [''] };
}
export function emptyCustomSection(title = 'Additional Information'): CustomSection {
  return { id: newId('cs'), title, items: [emptyCustomItem()] };
}
export function emptyDetail(label = ''): DetailItem {
  return { id: newId('d'), label, value: '' };
}

export function defaultSettings(template = 'classic'): CvSettings {
  return {
    template,
    accent: '',
    fontScale: 1,
    paper: 'A4',
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [...DEFAULT_HIDDEN_SECTIONS],
    sectionTitles: {},
    referencesOnRequest: false,
    showPhoto: false,
  };
}

export function emptyResume(template = 'classic'): ResumeData {
  return {
    version: 1,
    title: 'My CV',
    basics: {
      name: '',
      headline: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: '',
      github: '',
      summary: '',
      details: [],
      photo: '',
    },
    experience: [emptyExperience()],
    education: [emptyEducation()],
    skills: [emptySkillGroup()],
    projects: [],
    certifications: [],
    awards: [],
    languages: [],
    references: [],
    customSections: [],
    declaration: { text: DEFAULT_DECLARATION_TEXT, place: '', date: '', signature: '' },
    settings: defaultSettings(template),
  };
}

// ─── Lenient normaliser ──────────────────────────────────────────────────────
// Accepts anything (localStorage, API bodies, AI output) and always returns a
// valid ResumeData. Strings are trimmed to sane lengths to keep payloads small.

const MAX_STR = 2000;
const MAX_LONG = 6000;
const MAX_ITEMS = 40;

function str(v: unknown, max = MAX_STR): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.slice(0, max);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v).slice(0, max);
  return '';
}

/** Accepts string[] or a newline/bullet separated string. Keeps empty lines out. */
export function toLines(v: unknown, keepEmpty = false): string[] {
  let arr: unknown[] = [];
  if (Array.isArray(v)) arr = v;
  else if (typeof v === 'string') arr = v.split(/\r?\n/);
  const out = arr
    .map((x) => (typeof x === 'string' ? x : typeof x === 'object' && x && 'text' in (x as any) ? str((x as any).text) : str(x)))
    .map((s) => s.replace(/^\s*(?:[-*•●▪◦‣–]|\d+[.)])\s+/, '').replace(/\s+$/, ''))
    .map((s) => s.slice(0, MAX_STR));
  return (keepEmpty ? out : out.filter((s) => s.trim().length > 0)).slice(0, MAX_ITEMS);
}

function list<T>(v: unknown, map: (x: any) => T): T[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x) => x && typeof x === 'object').slice(0, MAX_ITEMS).map(map);
}

function id(v: unknown, prefix: string): string {
  const s = str(v, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  return s || newId(prefix);
}

function bool(v: unknown): boolean {
  return v === true || v === 'true' || v === 1;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** ~360px JPEG is 30–80 KB; anything far bigger wasn't resized by the app. */
export const MAX_PHOTO_CHARS = 400_000;
const PHOTO_RE = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;

/** Accepts only a small inline JPEG/PNG data URL (never a remote URL). */
export function photoDataUrl(v: unknown): string {
  return typeof v === 'string' && v.length <= MAX_PHOTO_CHARS && PHOTO_RE.test(v) ? v : '';
}

const BUILT_IN_KEYS = new Set<string>(DEFAULT_SECTION_ORDER);

function sectionKey(v: unknown): SectionKey | null {
  const s = str(v, 80);
  if (BUILT_IN_KEYS.has(s)) return s as SectionKey;
  if (s.startsWith('custom:') && s.length > 7) return s as SectionKey;
  return null;
}

export function normalizeResume(input: unknown, opts: { keepEmptyLines?: boolean } = {}): ResumeData {
  const keep = !!opts.keepEmptyLines;
  const src: any = input && typeof input === 'object' ? input : {};
  const b: any = src.basics && typeof src.basics === 'object' ? src.basics : {};
  const base = emptyResume();

  const settingsSrc: any = src.settings && typeof src.settings === 'object' ? src.settings : {};
  const order = Array.isArray(settingsSrc.sectionOrder)
    ? (settingsSrc.sectionOrder.map(sectionKey).filter(Boolean) as SectionKey[])
    : [...DEFAULT_SECTION_ORDER];
  const hidden = Array.isArray(settingsSrc.hiddenSections)
    ? (settingsSrc.hiddenSections.map(sectionKey).filter(Boolean) as SectionKey[])
    : [...DEFAULT_HIDDEN_SECTIONS];
  const titles: Partial<Record<BuiltInSectionKey, string>> = {};
  if (settingsSrc.sectionTitles && typeof settingsSrc.sectionTitles === 'object') {
    for (const k of DEFAULT_SECTION_ORDER) {
      const t = str(settingsSrc.sectionTitles[k], 60).trim();
      if (t) titles[k] = t;
    }
  }
  const scale = Number(settingsSrc.fontScale);

  const decl: any = src.declaration && typeof src.declaration === 'object' ? src.declaration : {};

  return {
    version: 1,
    title: str(src.title, 120) || base.title,
    basics: {
      name: str(b.name, 120),
      headline: str(b.headline ?? b.title ?? b.label, 160),
      email: str(b.email, 160),
      phone: str(b.phone, 60),
      location: str(b.location, 160),
      linkedin: str(b.linkedin, 300),
      website: str(b.website ?? b.portfolio ?? b.url, 300),
      github: str(b.github, 300),
      summary: str(b.summary, MAX_LONG),
      details: list(b.details, (x) => ({ id: id(x.id, 'd'), label: str(x.label, 60), value: str(x.value, 300) })),
      photo: photoDataUrl(b.photo),
    },
    experience: list(src.experience, (x) => ({
      id: id(x.id, 'x'),
      title: str(x.title ?? x.position, 160),
      company: str(x.company ?? x.organization ?? x.employer, 160),
      location: str(x.location, 160),
      startDate: str(x.startDate ?? x.start, 40),
      endDate: str(x.endDate ?? x.end, 40),
      current: bool(x.current) || /^present$|^current$|^now$/i.test(str(x.endDate ?? x.end).trim()),
      bullets: toLines(x.bullets ?? x.highlights ?? x.achievements ?? x.responsibilities, keep),
    })),
    education: list(src.education, (x) => ({
      id: id(x.id, 'e'),
      degree: str(x.degree ?? x.studyType, 200),
      school: str(x.school ?? x.institution, 200),
      location: str(x.location, 160),
      startDate: str(x.startDate ?? x.start, 40),
      endDate: str(x.endDate ?? x.end ?? x.graduationYear, 40),
      grade: str(x.grade ?? x.gpa ?? x.score, 80),
      bullets: toLines(x.bullets ?? x.details ?? x.courses, keep),
    })),
    skills: list(src.skills, (x) => ({
      id: id(x.id, 's'),
      name: str(x.name ?? x.category, 80),
      items: (Array.isArray(x.items ?? x.keywords)
        ? (x.items ?? x.keywords).map((s: unknown) => str(s, 80).trim())
        : str(x.items ?? x.keywords).split(/[,;\n]/).map((s) => s.trim())
      )
        .filter((s: string) => s.length > 0)
        .slice(0, 60),
    })),
    projects: list(src.projects, (x) => ({
      id: id(x.id, 'p'),
      name: str(x.name, 160),
      role: str(x.role, 120),
      url: str(x.url, 300),
      tech: Array.isArray(x.tech) ? x.tech.map((t: unknown) => str(t, 60)).join(', ') : str(x.tech ?? x.techStack, 300),
      startDate: str(x.startDate, 40),
      endDate: str(x.endDate, 40),
      description: str(x.description, MAX_STR),
      bullets: toLines(x.bullets ?? x.highlights, keep),
    })),
    certifications: list(src.certifications, (x) => ({
      id: id(x.id, 'c'),
      name: str(x.name, 200),
      issuer: str(x.issuer, 160),
      date: str(x.date, 40),
      url: str(x.url, 300),
    })),
    awards: list(src.awards, (x) => ({
      id: id(x.id, 'a'),
      title: str(x.title ?? x.name, 200),
      issuer: str(x.issuer ?? x.awarder, 160),
      date: str(x.date, 40),
      description: str(x.description ?? x.summary, MAX_STR),
    })),
    languages: list(src.languages, (x) => ({
      id: id(x.id, 'l'),
      name: str(x.name ?? x.language, 60),
      level: str(x.level ?? x.fluency, 60),
    })),
    references: list(src.references, (x) => ({
      id: id(x.id, 'r'),
      name: str(x.name, 120),
      title: str(x.title, 160),
      organization: str(x.organization ?? x.company, 160),
      email: str(x.email, 160),
      phone: str(x.phone, 60),
    })),
    customSections: list(src.customSections, (x) => ({
      id: id(x.id, 'cs'),
      title: str(x.title, 80) || 'Additional Information',
      items: list(x.items, (y) => ({
        id: id(y.id, 'ci'),
        heading: str(y.heading, 200),
        subheading: str(y.subheading, 200),
        date: str(y.date, 40),
        bullets: toLines(y.bullets, keep),
      })),
    })),
    declaration: {
      text: str(decl.text, MAX_STR) || DEFAULT_DECLARATION_TEXT,
      place: str(decl.place, 120),
      date: str(decl.date, 40),
      signature: str(decl.signature, 120),
    },
    settings: {
      template: str(settingsSrc.template, 40) || 'classic',
      accent: HEX.test(str(settingsSrc.accent)) ? str(settingsSrc.accent) : '',
      fontScale: Number.isFinite(scale) ? Math.min(1.15, Math.max(0.85, scale)) : 1,
      paper: settingsSrc.paper === 'LETTER' ? 'LETTER' : 'A4',
      sectionOrder: order.length ? order : [...DEFAULT_SECTION_ORDER],
      hiddenSections: hidden,
      sectionTitles: titles,
      referencesOnRequest: bool(settingsSrc.referencesOnRequest),
      showPhoto: bool(settingsSrc.showPhoto),
    },
  };
}

// ─── Section helpers used by every renderer ──────────────────────────────────

export function sectionTitle(data: ResumeData, key: SectionKey): string {
  if (key.startsWith('custom:')) {
    const cs = data.customSections.find((c) => `custom:${c.id}` === key);
    return cs?.title || 'Additional Information';
  }
  return data.settings.sectionTitles[key as BuiltInSectionKey] || DEFAULT_SECTION_TITLES[key as BuiltInSectionKey];
}

/** Every section key that exists in this CV, in display order. */
export function allSectionKeys(data: ResumeData): SectionKey[] {
  const customKeys = data.customSections.map((c) => `custom:${c.id}` as SectionKey);
  const known = new Set<SectionKey>([...DEFAULT_SECTION_ORDER, ...customKeys]);
  const ordered = data.settings.sectionOrder.filter((k) => known.has(k));
  const seen = new Set(ordered);
  // Anything not yet placed (e.g. a newly added custom section) goes before
  // the personal/references/declaration tail.
  const missing = [...DEFAULT_SECTION_ORDER, ...customKeys].filter((k) => !seen.has(k));
  const tailStart = ordered.findIndex((k) => k === 'personal' || k === 'references' || k === 'declaration');
  if (tailStart === -1) return [...ordered, ...missing];
  return [...ordered.slice(0, tailStart), ...missing, ...ordered.slice(tailStart)];
}

const nonEmpty = (s: string) => s.trim().length > 0;

export function hasSectionContent(data: ResumeData, key: SectionKey): boolean {
  switch (key) {
    case 'summary':
      return nonEmpty(data.basics.summary);
    case 'experience':
      return data.experience.some((x) => nonEmpty(x.title) || nonEmpty(x.company) || x.bullets.some(nonEmpty));
    case 'education':
      return data.education.some((x) => nonEmpty(x.degree) || nonEmpty(x.school));
    case 'skills':
      return data.skills.some((g) => g.items.some(nonEmpty));
    case 'projects':
      return data.projects.some((p) => nonEmpty(p.name) || nonEmpty(p.description) || p.bullets.some(nonEmpty));
    case 'certifications':
      return data.certifications.some((c) => nonEmpty(c.name));
    case 'awards':
      return data.awards.some((a) => nonEmpty(a.title));
    case 'languages':
      return data.languages.some((l) => nonEmpty(l.name));
    case 'personal':
      return data.basics.details.some((d) => nonEmpty(d.label) && nonEmpty(d.value));
    case 'references':
      return data.settings.referencesOnRequest || data.references.some((r) => nonEmpty(r.name));
    case 'declaration':
      return nonEmpty(data.declaration.text);
    default: {
      const cs = data.customSections.find((c) => `custom:${c.id}` === key);
      return !!cs && cs.items.some((i) => nonEmpty(i.heading) || i.bullets.some(nonEmpty));
    }
  }
}

/** The sections that will actually be printed, in order. */
export function visibleSections(data: ResumeData): SectionKey[] {
  const hidden = new Set(data.settings.hiddenSections);
  return allSectionKeys(data).filter((k) => !hidden.has(k) && hasSectionContent(data, k));
}

// ─── Formatting helpers ──────────────────────────────────────────────────────

export function dateRange(start: string, end: string, current = false): string {
  const s = start.trim();
  const e = current ? 'Present' : end.trim();
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/** "https://www.linkedin.com/in/jane/" → "linkedin.com/in/jane" */
export function displayUrl(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '');
}

export function hrefFor(url: string): string {
  const u = url.trim();
  if (!u) return '';
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  return `https://${u}`;
}

export interface ContactItem {
  kind: 'email' | 'phone' | 'location' | 'linkedin' | 'github' | 'website';
  text: string;
  href?: string;
}

export function contactItems(b: Basics): ContactItem[] {
  const items: ContactItem[] = [];
  if (b.email.trim()) items.push({ kind: 'email', text: b.email.trim(), href: `mailto:${b.email.trim()}` });
  if (b.phone.trim()) items.push({ kind: 'phone', text: b.phone.trim(), href: `tel:${b.phone.replace(/[^+\d]/g, '')}` });
  if (b.location.trim()) items.push({ kind: 'location', text: b.location.trim() });
  if (b.linkedin.trim()) items.push({ kind: 'linkedin', text: displayUrl(b.linkedin), href: hrefFor(b.linkedin) });
  if (b.github.trim()) items.push({ kind: 'github', text: displayUrl(b.github), href: hrefFor(b.github) });
  if (b.website.trim()) items.push({ kind: 'website', text: displayUrl(b.website), href: hrefFor(b.website) });
  return items;
}

export function cleanLines(lines: string[]): string[] {
  return lines.map((l) => l.trim()).filter((l) => l.length > 0);
}

export function safeFileName(name: string, fallback = 'CV'): string {
  // ASCII only: the name ends up in a Content-Disposition header.
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return base || fallback;
}
