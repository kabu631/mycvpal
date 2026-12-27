/**
 * CV template registry.
 *
 * Every template is single-column with real, selectable text, conventional
 * section headings and no tables/images for key content — the formatting rules
 * Applicant Tracking Systems parse reliably. Templates differ in typography,
 * header treatment, heading style, entry layout, density and colour.
 *
 * One renderer per output format (PDF / DOCX / LaTeX) reads these settings, so
 * a template looks consistent everywhere and adding one is just configuration.
 */

export type FontKey = 'Lato' | 'Carlito' | 'Merriweather' | 'EBGaramond' | 'Inter' | 'SourceSerif4';

export type HeaderStyle = 'left' | 'centered' | 'band' | 'split';
export type SectionTitleStyle = 'rule' | 'accent-rule' | 'bar' | 'line-after' | 'shaded' | 'double-rule';
export type EntryStyle = 'title-company-inline' | 'company-first' | 'stacked';
export type SkillsStyle = 'table' | 'grouped' | 'inline' | 'chips';

/**
 * Two-column layout. The sidebar is still real text in reading order
 * (sidebar first, then main), so ATS parsers read it as plain sections.
 * Word and LaTeX exports always use one column, the ATS-safest form.
 */
export interface SidebarSpec {
  side: 'left' | 'right';
  /** Width in pt (A4 page is 595pt wide). */
  width: number;
  /** dark = accent-filled with white text; tint = pale accent wash. */
  tone: 'dark' | 'tint';
  /** Built-in sections that render in the sidebar; everything else goes in the main column. */
  sections: string[];
}

export interface CvTemplate {
  id: string;
  name: string;
  tier: 'free' | 'pro';
  tagline: string;
  description: string;
  bestFor: string;
  fonts: { body: FontKey; heading: FontKey; name: FontKey };
  /** Base body font size in pt (scaled by the user's font-size setting). */
  baseSize: number;
  lineHeight: number;
  /** Page margins in pt. */
  margin: { x: number; y: number };
  header: HeaderStyle;
  nameUppercase: boolean;
  nameSize: number;
  nameLetterSpacing: number;
  sectionTitle: SectionTitleStyle;
  sectionTitleUppercase: boolean;
  sectionTitleSize: number;
  sectionTitleLetterSpacing: number;
  /** Space above each section, pt. */
  sectionGap: number;
  entry: EntryStyle;
  skills: SkillsStyle;
  bullet: string;
  defaultAccent: string;
  /** Whether the accent colour tints the name (otherwise near-black). */
  accentName: boolean;
  /** Word-safe fonts used for DOCX output. */
  docxFonts: { body: string; heading: string };
  /** Header alignment used in LaTeX export. */
  latexHeader: 'center' | 'left';
  /** Present on two-column templates only. */
  sidebar?: SidebarSpec;
  /** Templates with a photo slot. Without a photo, a monogram of the initials is shown. */
  photo?: 'circle' | 'rounded';
  /** Short label for the gallery ("New", "Photo"). */
  badge?: string;
}

export const ACCENT_SWATCHES: { name: string; value: string }[] = [
  { name: 'Black', value: '#111111' },
  { name: 'Navy', value: '#1F3A5F' },
  { name: 'Blue', value: '#1D4ED8' },
  { name: 'Teal', value: '#0F766E' },
  { name: 'Emerald', value: '#047857' },
  { name: 'Burgundy', value: '#881337' },
  { name: 'Purple', value: '#5B21B6' },
  { name: 'Slate', value: '#334155' },
  { name: 'Copper', value: '#9A3412' },
];

export const CV_TEMPLATES: CvTemplate[] = [
  // ── FREE ──────────────────────────────────────────────────────────────────
  {
    id: 'classic',
    name: 'Classic',
    tier: 'free',
    tagline: 'The timeless standard',
    description:
      'Centred name, serif type and ruled capital headings — the traditional CV recruiters trust. Parses cleanly in every ATS.',
    bestFor: 'Any industry · Government · Banking · Education',
    fonts: { body: 'SourceSerif4', heading: 'SourceSerif4', name: 'SourceSerif4' },
    baseSize: 10,
    lineHeight: 1.38,
    margin: { x: 50, y: 42 },
    header: 'centered',
    nameUppercase: true,
    nameSize: 21,
    nameLetterSpacing: 1.2,
    sectionTitle: 'rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 11,
    sectionTitleLetterSpacing: 0.4,
    sectionGap: 13,
    entry: 'title-company-inline',
    skills: 'table',
    bullet: '•',
    defaultAccent: '#111111',
    accentName: false,
    docxFonts: { body: 'Cambria', heading: 'Cambria' },
    latexHeader: 'center',
  },
  {
    id: 'simple',
    name: 'Simple ATS',
    tier: 'free',
    tagline: 'Maximum ATS safety',
    description:
      'A plain, Calibri-style layout with zero decoration. The safest choice for strict online application portals.',
    bestFor: 'Online portals · Large employers · Entry level',
    fonts: { body: 'Carlito', heading: 'Carlito', name: 'Carlito' },
    baseSize: 10.5,
    lineHeight: 1.32,
    margin: { x: 48, y: 40 },
    header: 'left',
    nameUppercase: false,
    nameSize: 22,
    nameLetterSpacing: 0,
    sectionTitle: 'rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 11,
    sectionTitleLetterSpacing: 0.6,
    sectionGap: 12,
    entry: 'stacked',
    skills: 'grouped',
    bullet: '•',
    defaultAccent: '#111111',
    accentName: false,
    docxFonts: { body: 'Calibri', heading: 'Calibri' },
    latexHeader: 'left',
  },
  {
    id: 'nova',
    name: 'Nova',
    tier: 'free',
    tagline: 'Clean, current, confident',
    description:
      'A split header with your contact details stacked on the right, Inter type and skill tags. Looks designed while staying one column.',
    bestFor: 'Graduates · Tech · Marketing · Any modern role',
    fonts: { body: 'Inter', heading: 'Inter', name: 'Inter' },
    baseSize: 9.4,
    lineHeight: 1.45,
    margin: { x: 44, y: 40 },
    header: 'split',
    nameUppercase: false,
    nameSize: 26,
    nameLetterSpacing: -0.6,
    sectionTitle: 'line-after',
    sectionTitleUppercase: true,
    sectionTitleSize: 9,
    sectionTitleLetterSpacing: 1.6,
    sectionGap: 14,
    entry: 'stacked',
    skills: 'chips',
    bullet: '–',
    defaultAccent: '#0F766E',
    accentName: false,
    docxFonts: { body: 'Arial', heading: 'Arial' },
    latexHeader: 'left',
    badge: 'New',
  },
  // ── PRO ───────────────────────────────────────────────────────────────────
  {
    id: 'horizon',
    name: 'Horizon',
    tier: 'pro',
    tagline: 'Dark sidebar, photo, standout',
    description:
      'A deep-coloured sidebar with your photo (or monogram), contact details, skill tags and languages, beside a spacious main column. Two columns that ATS still reads in order.',
    bestFor: 'Tech · Design · Hospitality · Gulf & Europe applications',
    fonts: { body: 'Inter', heading: 'Inter', name: 'Inter' },
    baseSize: 9.3,
    lineHeight: 1.45,
    margin: { x: 30, y: 38 },
    header: 'left',
    nameUppercase: false,
    nameSize: 27,
    nameLetterSpacing: -0.6,
    sectionTitle: 'accent-rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 9.2,
    sectionTitleLetterSpacing: 1.5,
    sectionGap: 14,
    entry: 'stacked',
    skills: 'chips',
    bullet: '•',
    defaultAccent: '#1E3A5F',
    accentName: false,
    docxFonts: { body: 'Arial', heading: 'Arial' },
    latexHeader: 'left',
    sidebar: { side: 'left', width: 182, tone: 'dark', sections: ['skills', 'languages', 'certifications', 'personal'] },
    photo: 'circle',
    badge: 'Photo',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tier: 'pro',
    tagline: 'Soft sidebar, editorial type',
    description:
      'Merriweather name and headings over a Lato body, with a pale tinted sidebar on the right for skills, education and languages.',
    bestFor: 'Healthcare · Education · Business · NGOs',
    fonts: { body: 'Lato', heading: 'Merriweather', name: 'Merriweather' },
    baseSize: 9.6,
    lineHeight: 1.45,
    margin: { x: 34, y: 40 },
    header: 'left',
    nameUppercase: false,
    nameSize: 25,
    nameLetterSpacing: 0,
    sectionTitle: 'bar',
    sectionTitleUppercase: false,
    sectionTitleSize: 11.5,
    sectionTitleLetterSpacing: 0.1,
    sectionGap: 14,
    entry: 'stacked',
    skills: 'chips',
    bullet: '•',
    defaultAccent: '#7C2D12',
    accentName: true,
    docxFonts: { body: 'Calibri', heading: 'Georgia' },
    latexHeader: 'left',
    sidebar: { side: 'right', width: 176, tone: 'tint', sections: ['skills', 'education', 'languages', 'certifications', 'awards', 'personal'] },
    photo: 'rounded',
    badge: 'Photo',
  },
  {
    id: 'executive',
    name: 'Executive',
    tier: 'pro',
    tagline: 'Boardroom-ready elegance',
    description:
      'Garamond typography, letter-spaced name and company-first entries in the Harvard style. Understated and authoritative.',
    bestFor: 'Senior managers · Directors · Consulting · Law',
    fonts: { body: 'EBGaramond', heading: 'EBGaramond', name: 'EBGaramond' },
    baseSize: 11,
    lineHeight: 1.3,
    margin: { x: 52, y: 42 },
    header: 'centered',
    nameUppercase: true,
    nameSize: 24,
    nameLetterSpacing: 3,
    sectionTitle: 'double-rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 11.5,
    sectionTitleLetterSpacing: 1.6,
    sectionGap: 13,
    entry: 'company-first',
    skills: 'grouped',
    bullet: '•',
    defaultAccent: '#1F3A5F',
    accentName: true,
    docxFonts: { body: 'Garamond', heading: 'Garamond' },
    latexHeader: 'center',
  },
  {
    id: 'modern',
    name: 'Modern',
    tier: 'pro',
    tagline: 'Crisp, confident, contemporary',
    description:
      'Clean Inter typography with a bold name and colour-accented headings. Polished without sacrificing ATS parsing.',
    bestFor: 'Tech · Product · Marketing · Startups',
    fonts: { body: 'Inter', heading: 'Inter', name: 'Inter' },
    baseSize: 9.6,
    lineHeight: 1.42,
    margin: { x: 46, y: 40 },
    header: 'left',
    nameUppercase: false,
    nameSize: 25,
    nameLetterSpacing: -0.3,
    sectionTitle: 'accent-rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 10,
    sectionTitleLetterSpacing: 1.2,
    sectionGap: 13,
    entry: 'stacked',
    skills: 'grouped',
    bullet: '•',
    defaultAccent: '#1D4ED8',
    accentName: false,
    docxFonts: { body: 'Arial', heading: 'Arial' },
    latexHeader: 'left',
  },
  {
    id: 'prestige',
    name: 'Prestige',
    tier: 'pro',
    tagline: 'Statement header, clean body',
    description:
      'A full-width colour header band with a Merriweather name over a highly readable Lato body. Memorable at a glance.',
    bestFor: 'Leadership · Sales · Business development',
    fonts: { body: 'Lato', heading: 'Merriweather', name: 'Merriweather' },
    baseSize: 10,
    lineHeight: 1.4,
    margin: { x: 46, y: 38 },
    header: 'band',
    nameUppercase: false,
    nameSize: 24,
    nameLetterSpacing: 0.2,
    sectionTitle: 'bar',
    sectionTitleUppercase: false,
    sectionTitleSize: 12,
    sectionTitleLetterSpacing: 0.2,
    sectionGap: 14,
    entry: 'stacked',
    skills: 'grouped',
    bullet: '•',
    defaultAccent: '#1F3A5F',
    accentName: false,
    docxFonts: { body: 'Calibri', heading: 'Georgia' },
    latexHeader: 'left',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    tier: 'pro',
    tagline: 'Refined serif with modern lines',
    description:
      'Source Serif headings with flowing rules beside each title over a Lato body — sophisticated and warm.',
    bestFor: 'Healthcare · Education · NGOs · Hospitality',
    fonts: { body: 'Lato', heading: 'SourceSerif4', name: 'SourceSerif4' },
    baseSize: 10,
    lineHeight: 1.42,
    margin: { x: 50, y: 42 },
    header: 'centered',
    nameUppercase: false,
    nameSize: 26,
    nameLetterSpacing: 0.4,
    sectionTitle: 'line-after',
    sectionTitleUppercase: true,
    sectionTitleSize: 10.5,
    sectionTitleLetterSpacing: 1.8,
    sectionGap: 14,
    entry: 'title-company-inline',
    skills: 'grouped',
    bullet: '•',
    defaultAccent: '#881337',
    accentName: true,
    docxFonts: { body: 'Calibri', heading: 'Cambria' },
    latexHeader: 'center',
  },
  {
    id: 'tech',
    name: 'Tech Pro',
    tier: 'pro',
    tagline: 'Skills and projects up front',
    description:
      'Compact Lato layout with categorised tech stacks, prominent GitHub/portfolio links and project highlights.',
    bestFor: 'Software · Data · DevOps · IT',
    fonts: { body: 'Lato', heading: 'Lato', name: 'Lato' },
    baseSize: 9.8,
    lineHeight: 1.38,
    margin: { x: 42, y: 36 },
    header: 'left',
    nameUppercase: false,
    nameSize: 24,
    nameLetterSpacing: 0,
    sectionTitle: 'accent-rule',
    sectionTitleUppercase: true,
    sectionTitleSize: 10.5,
    sectionTitleLetterSpacing: 1,
    sectionGap: 11,
    entry: 'stacked',
    skills: 'table',
    bullet: '•',
    defaultAccent: '#0F766E',
    accentName: true,
    docxFonts: { body: 'Calibri', heading: 'Calibri' },
    latexHeader: 'left',
  },
  {
    id: 'compact',
    name: 'Compact',
    tier: 'pro',
    tagline: 'Fits a long career on one page',
    description:
      'Tight spacing, shaded section bars and Carlito type to fit 10+ years of experience on a single, readable page.',
    bestFor: 'Experienced professionals · Engineers · Finance',
    fonts: { body: 'Carlito', heading: 'Carlito', name: 'Carlito' },
    baseSize: 9.8,
    lineHeight: 1.26,
    margin: { x: 36, y: 32 },
    header: 'left',
    nameUppercase: true,
    nameSize: 20,
    nameLetterSpacing: 1,
    sectionTitle: 'shaded',
    sectionTitleUppercase: true,
    sectionTitleSize: 10.5,
    sectionTitleLetterSpacing: 0.8,
    sectionGap: 9,
    entry: 'title-company-inline',
    skills: 'table',
    bullet: '•',
    defaultAccent: '#334155',
    accentName: false,
    docxFonts: { body: 'Calibri', heading: 'Calibri' },
    latexHeader: 'left',
  },
];

export const FREE_TEMPLATE_IDS = CV_TEMPLATES.filter((t) => t.tier === 'free').map((t) => t.id);

export function getTemplate(id: string | undefined | null): CvTemplate {
  return CV_TEMPLATES.find((t) => t.id === id) ?? CV_TEMPLATES[0];
}

export function isProTemplate(id: string | undefined | null): boolean {
  return getTemplate(id).tier === 'pro';
}

/** The accent colour that will actually be used for a CV. */
export function resolveAccent(templateId: string, accent: string | undefined): string {
  return accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : getTemplate(templateId).defaultAccent;
}

// ─── Colour helpers ──────────────────────────────────────────────────────────

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Mix a colour with white. amount=0.9 → 90% white. */
export function tint(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const m = (c: number) => Math.round(c + (255 - c) * amount);
  return `#${[m(r), m(g), m(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Relative luminance check — used to pick white or dark text on a band. */
export function isDark(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 150;
}
