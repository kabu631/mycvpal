/**
 * Deterministic LaTeX export. Every user string is escaped, so the output always
 * compiles with pdfLaTeX (locally or on Overleaf). Fonts are Latin Modern and the
 * glyph-to-unicode map is enabled so the compiled PDF stays ATS-parseable.
 */
import {
  ResumeData,
  SectionKey,
  visibleSections,
  sectionTitle,
  contactItems,
  dateRange,
  cleanLines,
  displayUrl,
  hrefFor,
} from './schema';
import { getTemplate, resolveAccent, FontKey } from './templates';

const CHAR_MAP: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
  '•': '\\textbullet{}',
  '●': '\\textbullet{}',
  '–': '--',
  '—': '---',
  '“': '``',
  '”': "''",
  '‘': '`',
  '’': "'",
  '…': '\\ldots{}',
  '→': '$\\rightarrow$',
  '·': '\\textperiodcentered{}',
  '€': '\\texteuro{}',
  '£': '\\pounds{}',
  '₹': 'Rs.',
  '°': '\\textdegree{}',
  '×': '$\\times$',
  '±': '$\\pm$',
  '\u00a0': '~',
  '\t': ' ',
  // A "[" right after a line break "\\" would be read as an optional argument.
  '[': '{[}',
  ']': '{]}',
};

/** Escape arbitrary text for LaTeX. Unsupported characters (emoji, non-Latin scripts) are dropped. */
export function escapeLatex(input: string): string {
  let out = '';
  for (const ch of input.replace(/\r/g, '')) {
    if (CHAR_MAP[ch] !== undefined) out += CHAR_MAP[ch];
    else if (ch === '\n') out += ' ';
    else {
      const code = ch.codePointAt(0)!;
      // Basic Latin, Latin-1 Supplement, Latin Extended-A are covered by T1 + utf8.
      if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa1 && code <= 0x17f)) out += ch;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

const e = escapeLatex;

function urlArg(url: string): string {
  // \href's URL argument: escape only what breaks it.
  return hrefFor(url).replace(/\\/g, '/').replace(/([%#{}])/g, '\\$1');
}

const SANS: FontKey[] = ['Lato', 'Carlito', 'Inter'];

function bullets(lines: string[]): string {
  const l = cleanLines(lines);
  if (!l.length) return '';
  return `\\begin{itemize}\n${l.map((x) => `  \\item ${e(x)}`).join('\n')}\n\\end{itemize}\n`;
}

function entry(style: string, h: { title: string; org: string; location: string; dates: string; extra?: string }): string {
  const t = e(h.title);
  const o = e(h.org);
  const loc = e(h.location);
  const d = e(h.dates);
  const x = e(h.extra || '');
  const lines: string[] = [];
  if (style === 'company-first') {
    lines.push(`\\textbf{${o || t}}${loc ? ` \\hfill ${loc}` : ''}`);
    if ((o && t) || d) lines.push(`\\textit{${o ? t : ''}}${d ? ` \\hfill \\textit{${d}}` : ''}`);
    if (x) lines.push(x);
  } else if (style === 'stacked') {
    lines.push(`\\textbf{${t || o}}${d ? ` \\hfill ${d}` : ''}`);
    const second = [t && o ? `\\textbf{\\color{accent}${o}}` : '', t && loc ? loc : ''].filter(Boolean).join(' \\textperiodcentered{} ');
    if (second || x) lines.push(`${second}${x ? ` \\hfill ${x}` : ''}`);
  } else {
    lines.push(`\\textbf{${t || o}}${t && o ? ` --- \\textit{${o}}` : ''}${d ? ` \\hfill \\textit{${d}}` : ''}`);
    if (loc || x) lines.push(`\\textit{${loc}}${x ? ` \\hfill ${x}` : ''}`);
  }
  return lines.join(' \\\\\n') + '\n';
}

function section(data: ResumeData, k: SectionKey, entryStyle: string, skillsStyle: string): string {
  switch (k) {
    case 'summary':
      return data.basics.summary
        .split(/\n{2,}/)
        .map((p) => e(p))
        .filter(Boolean)
        .join('\n\n') + '\n';
    case 'experience':
      return data.experience
        .filter((x) => x.title.trim() || x.company.trim() || cleanLines(x.bullets).length)
        .map((x) => entry(entryStyle, { title: x.title, org: x.company, location: x.location, dates: dateRange(x.startDate, x.endDate, x.current) }) + bullets(x.bullets))
        .join('\\vspace{4pt}\n');
    case 'education':
      return data.education
        .filter((x) => x.degree.trim() || x.school.trim())
        .map((x) => entry(entryStyle, { title: x.degree, org: x.school, location: x.location, dates: dateRange(x.startDate, x.endDate), extra: x.grade }) + bullets(x.bullets))
        .join('\\vspace{4pt}\n');
    case 'skills': {
      const groups = data.skills.filter((g) => g.items.some((s) => s.trim()));
      const items = (g: { items: string[] }) => g.items.map((s) => e(s)).filter(Boolean).join(', ');
      if (!groups.some((g) => g.name.trim()) || skillsStyle === 'inline') {
        return groups.flatMap((g) => g.items.map((s) => e(s)).filter(Boolean)).join(' \\textbullet{} ') + '\n';
      }
      return groups.map((g) => `${g.name.trim() ? `\\textbf{${e(g.name)}:} ` : ''}${items(g)}`).join(' \\\\\n') + '\n';
    }
    case 'projects':
      return data.projects
        .filter((p) => p.name.trim() || p.description.trim() || cleanLines(p.bullets).length)
        .map((p) => {
          const dates = e(dateRange(p.startDate, p.endDate));
          let s = `\\textbf{${e(p.name)}}${p.role.trim() ? ` --- \\textit{${e(p.role)}}` : ''}${dates ? ` \\hfill ${dates}` : ''}`;
          const meta = [p.tech.trim() ? e(p.tech) : '', p.url.trim() ? `\\href{${urlArg(p.url)}}{${e(displayUrl(p.url))}}` : '']
            .filter(Boolean)
            .join(' \\textperiodcentered{} ');
          if (meta) s += ` \\\\\n{\\small\\textit{${meta}}}`;
          if (p.description.trim()) s += ` \\\\\n${e(p.description)}`;
          return s + '\n' + bullets(p.bullets);
        })
        .join('\\vspace{4pt}\n');
    case 'certifications':
      return data.certifications
        .filter((c) => c.name.trim())
        .map((c) => `\\textbf{${e(c.name)}}${c.issuer.trim() ? ` --- ${e(c.issuer)}` : ''}${c.date.trim() ? ` \\hfill ${e(c.date)}` : ''}`)
        .join(' \\\\\n') + '\n';
    case 'awards':
      return data.awards
        .filter((a) => a.title.trim())
        .map(
          (a) =>
            `\\textbf{${e(a.title)}}${a.issuer.trim() ? ` --- ${e(a.issuer)}` : ''}${a.date.trim() ? ` \\hfill ${e(a.date)}` : ''}${a.description.trim() ? ` \\\\\n${e(a.description)}` : ''}`,
        )
        .join(' \\\\[2pt]\n') + '\n';
    case 'languages':
      return (
        data.languages
          .filter((l) => l.name.trim())
          .map((l) => (l.level.trim() ? `${e(l.name)} (${e(l.level)})` : e(l.name)))
          .join(' \\textbullet{} ') + '\n'
      );
    case 'personal':
      return (
        data.basics.details
          .filter((d) => d.label.trim() && d.value.trim())
          .map((d) => `\\textbf{${e(d.label)}:} ${e(d.value)}`)
          .join(' \\\\\n') + '\n'
      );
    case 'references': {
      const refs = data.references.filter((r) => r.name.trim());
      if (!refs.length) return 'Available upon request.\n';
      return (
        refs
          .map((r) => {
            const lines = [`\\textbf{${e(r.name)}}`, ...[r.title, r.organization, r.email, r.phone].filter((s) => s.trim()).map(e)];
            return `\\begin{minipage}[t]{0.48\\textwidth}\n${lines.join(' \\\\\n')}\n\\end{minipage}`;
          })
          .join('\\hfill\n') + '\n'
      );
    }
    case 'declaration': {
      const d = data.declaration;
      const sig = e(d.signature.trim() || data.basics.name);
      const left = [d.place.trim() ? `Place: ${e(d.place)}` : '', d.date.trim() ? `Date: ${e(d.date)}` : ''].filter(Boolean).join(' \\\\ ');
      return `${e(d.text)}\n\n\\vspace{14pt}\n\\begin{minipage}[b]{0.5\\textwidth}${left || '~'}\\end{minipage}\\hfill\\textbf{${sig}}\n`;
    }
    default: {
      const cs = data.customSections.find((c) => `custom:${c.id}` === k);
      if (!cs) return '';
      return cs.items
        .filter((it) => it.heading.trim() || cleanLines(it.bullets).length)
        .map((it) => {
          let s = '';
          if (it.heading.trim()) {
            s += `\\textbf{${e(it.heading)}}${it.date.trim() ? ` \\hfill ${e(it.date)}` : ''}`;
            if (it.subheading.trim()) s += ` \\\\\n\\textit{${e(it.subheading)}}`;
            s += '\n';
          }
          return s + bullets(it.bullets);
        })
        .join('\\vspace{4pt}\n');
    }
  }
}

export function renderCvLatex(data: ResumeData): string {
  const t = getTemplate(data.settings.template);
  const accent = resolveAccent(t.id, data.settings.accent).replace('#', '').toUpperCase();
  const paper = data.settings.paper === 'LETTER' ? 'letterpaper' : 'a4paper';
  const mx = (t.margin.x / 72).toFixed(2);
  const my = (t.margin.y / 72).toFixed(2);
  const size = data.settings.fontScale >= 1.05 ? '11pt' : '10pt';
  const sans = SANS.includes(t.fonts.body);
  const b = data.basics;
  const name = e(b.name) || 'Your Name';
  const center = t.latexHeader === 'center';

  const items = contactItems(b);
  const fmt = (list: typeof items) =>
    list.map((c) => (c.href && c.kind !== 'phone' ? `\\href{${urlArg(c.href)}}{${e(c.text)}}` : e(c.text))).join('\\hspace{0.6em}|\\hspace{0.6em}');
  // One line when it fits, otherwise personal details then web links (as in the PDF).
  const personal = items.filter((c) => c.kind === 'email' || c.kind === 'phone' || c.kind === 'location');
  const links = items.filter((c) => !personal.includes(c));
  const long = items.reduce((n, c) => n + c.text.length + 4, 0) > 92;
  const contacts = long && personal.length && links.length ? `${fmt(personal)} \\\\ ${fmt(links)}` : fmt(items);

  const headerLines = [
    `{\\LARGE\\bfseries ${t.nameUppercase ? `\\MakeUppercase{${name}}` : name}}`,
    b.headline.trim() ? `{\\large ${e(b.headline)}}` : '',
    contacts ? `{\\small ${contacts}}` : '',
  ].filter(Boolean);

  const header = center
    ? `\\begin{center}\n${headerLines.join(' \\\\[3pt]\n')}\n\\end{center}\n\\vspace{-6pt}`
    : `${headerLines.join(' \\\\[3pt]\n')}\n\\vspace{4pt}`;

  const body = visibleSections(data)
    .map((k) => `\\section{${e(sectionTitle(data, k))}}\n${section(data, k, t.entry, t.skills)}`)
    .join('\n');

  return `% Generated by myCVpal (https://mycvfriend.com) — compiles with pdfLaTeX / Overleaf
\\documentclass[${size},${paper}]{article}
\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage{lmodern}
${sans ? '\\renewcommand{\\familydefault}{\\sfdefault}\n' : ''}\\usepackage[${paper},left=${mx}in,right=${mx}in,top=${my}in,bottom=${my}in]{geometry}
\\usepackage[dvipsnames]{xcolor}
\\usepackage{enumitem}
\\usepackage{titlesec}
\\usepackage[hidelinks]{hyperref}

% Make the PDF text machine-readable for Applicant Tracking Systems
\\ifdefined\\pdfgentounicode
  \\input{glyphtounicode}
  \\pdfgentounicode=1
\\fi

\\definecolor{accent}{HTML}{${accent}}
\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0pt}
\\setlist[itemize]{leftmargin=1.4em,itemsep=1pt,topsep=2pt,parsep=0pt,partopsep=0pt,label=\\textbullet}
\\titleformat{\\section}{\\color{accent}\\large\\bfseries}{}{0em}{${t.sectionTitleUppercase ? '\\MakeUppercase' : ''}}[{\\color{accent}\\titlerule}]
\\titlespacing*{\\section}{0pt}{11pt}{5pt}
\\hypersetup{pdftitle={${name} -- CV},pdfauthor={${name}},pdfcreator={myCVpal}}

\\begin{document}

${header}

${body}
\\end{document}
`;
}
