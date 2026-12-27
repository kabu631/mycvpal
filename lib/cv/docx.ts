/**
 * DOCX renderer. Produces an ATS-friendly Word document from ResumeData using
 * only Word-native constructs: real bullet lists, right tab stops for dates,
 * paragraph borders/shading for rules — no tables, text boxes, images or
 * header/footer parts (which many ATS parsers skip).
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LevelFormat,
  Packer,
  Paragraph,
  ShadingType,
  TabStopType,
  TextRun,
  ParagraphChild,
} from 'docx';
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
import { getTemplate, resolveAccent, tint, isDark, CvTemplate } from './templates';

const INK = '1B1D21';
const MUTED = '4B515B';

const hex = (c: string) => c.replace('#', '').toUpperCase();

interface DCtx {
  t: CvTemplate;
  accent: string; // no '#'
  headingColor: string;
  body: string;
  heading: string;
  size: (pt: number) => number; // half-points
  contentWidth: number; // twips
  justify: boolean;
}

function run(text: string, o: { bold?: boolean; italics?: boolean; color?: string; size?: number; font?: string; allCaps?: boolean; characterSpacing?: number } = {}) {
  return new TextRun({ text, ...o });
}

function rightTab(ctx: DCtx) {
  return [{ type: TabStopType.RIGHT, position: ctx.contentWidth }];
}

function sectionHeading(ctx: DCtx, title: string): Paragraph {
  const { t } = ctx;
  const text = t.sectionTitleUppercase ? title.toUpperCase() : title;
  const textColor =
    t.sectionTitle === 'rule' || t.sectionTitle === 'bar' ? ctx.headingColor : ctx.accent;
  const runs = [
    run(text, {
      bold: true,
      color: textColor,
      size: ctx.size(t.sectionTitleSize),
      font: ctx.heading,
      characterSpacing: Math.round(t.sectionTitleLetterSpacing * 20),
    }),
  ];
  const spacing = { before: Math.round(t.sectionGap * 20), after: 100 };

  switch (t.sectionTitle) {
    case 'rule':
      return new Paragraph({ children: runs, spacing, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ctx.headingColor, space: 2 } } });
    case 'accent-rule':
      return new Paragraph({ children: runs, spacing, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D5D9DF', space: 2 } } });
    case 'bar':
      return new Paragraph({ children: runs, spacing, keepNext: true, border: { left: { style: BorderStyle.SINGLE, size: 24, color: ctx.accent, space: 6 } } });
    case 'line-after':
      return new Paragraph({ children: runs, spacing, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: hex(tint('#' + ctx.accent, 0.5)), space: 2 } } });
    case 'shaded':
      return new Paragraph({
        children: runs,
        spacing,
        keepNext: true,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: hex(tint('#' + ctx.accent, 0.87)) },
        indent: { left: 60, right: 60 },
      });
    case 'double-rule':
    default:
      return new Paragraph({ children: runs, spacing, keepNext: true, border: { bottom: { style: BorderStyle.DOUBLE, size: 6, color: ctx.accent, space: 2 } } });
  }
}

function bullet(ctx: DCtx, text: string): Paragraph {
  return new Paragraph({
    children: [run(text)],
    numbering: { reference: 'cv-bullets', level: 0 },
    spacing: { after: 30 },
    alignment: AlignmentType.LEFT,
  });
}

function rowPara(ctx: DCtx, left: ParagraphChild[], right: string, rightOpts: { italics?: boolean; color?: string } = {}, opts: { keepNext?: boolean; before?: number } = {}): Paragraph {
  const children: ParagraphChild[] = [...left];
  if (right) children.push(run(`\t${right}`, { color: rightOpts.color ?? MUTED, italics: rightOpts.italics }));
  return new Paragraph({ children, tabStops: rightTab(ctx), keepNext: opts.keepNext ?? true, spacing: { before: opts.before ?? 0, after: 0 } });
}

interface Head {
  title: string;
  org: string;
  location: string;
  dates: string;
  extraRight?: string;
}

function entryHead(ctx: DCtx, h: Head, before: number): Paragraph[] {
  const { t } = ctx;
  const out: Paragraph[] = [];
  if (t.entry === 'company-first') {
    out.push(rowPara(ctx, [run(h.org || h.title, { bold: true })], h.location, {}, { before }));
    if ((h.org && h.title) || h.dates) out.push(rowPara(ctx, [run(h.org ? h.title : '', { italics: true })], h.dates, { italics: true }));
    if (h.extraRight) out.push(rowPara(ctx, [run(h.extraRight, { color: MUTED })], ''));
    return out;
  }
  if (t.entry === 'stacked') {
    out.push(rowPara(ctx, [run(h.title || h.org, { bold: true })], h.dates, {}, { before }));
    if (h.title && (h.org || h.location)) {
      const left: ParagraphChild[] = [];
      if (h.org) left.push(run(h.org, { bold: true, color: t.accentName || t.sectionTitle === 'accent-rule' ? ctx.accent : INK }));
      if (h.org && h.location) left.push(run('  ·  ', { color: MUTED }));
      if (h.location) left.push(run(h.location, { color: MUTED }));
      out.push(rowPara(ctx, left, h.extraRight || ''));
    } else if (h.extraRight) out.push(rowPara(ctx, [run(h.extraRight, { color: MUTED })], ''));
    return out;
  }
  // title-company-inline
  const left: ParagraphChild[] = [run(h.title || h.org, { bold: true })];
  if (h.title && h.org) left.push(run(' — '), run(h.org, { italics: true }));
  out.push(rowPara(ctx, left, h.dates, { italics: true }, { before }));
  if (h.location || h.extraRight) out.push(rowPara(ctx, [run(h.location, { italics: true, color: MUTED })], h.extraRight || ''));
  return out;
}

function withBullets(ctx: DCtx, head: Paragraph[], bullets: string[]): Paragraph[] {
  const lines = cleanLines(bullets);
  const out = [...head];
  out.push(...lines.map((l) => bullet(ctx, l)));
  return out;
}

function labelValue(ctx: DCtx, label: string, value: string): Paragraph {
  const col = Math.round(ctx.contentWidth * 0.25);
  return new Paragraph({
    children: [run(label, { bold: true }), run(`\t${value}`)],
    tabStops: [{ type: TabStopType.LEFT, position: col }],
    indent: { left: col, hanging: col },
    spacing: { after: 30 },
  });
}

function sectionParas(ctx: DCtx, data: ResumeData, k: SectionKey): Paragraph[] {
  const { t } = ctx;
  const gap = Math.round(Math.max(5, t.sectionGap * 0.55) * 20);
  const para = (text: string, o: { color?: string; italics?: boolean } = {}) =>
    new Paragraph({ children: [run(text, o)], alignment: ctx.justify ? AlignmentType.JUSTIFIED : AlignmentType.LEFT, spacing: { after: 60 } });

  switch (k) {
    case 'summary':
      return data.basics.summary
        .split(/\n{2,}/)
        .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
        .filter(Boolean)
        .map((p) => para(p));

    case 'experience':
      return data.experience
        .filter((x) => x.title.trim() || x.company.trim() || cleanLines(x.bullets).length)
        .flatMap((x, i) =>
          withBullets(
            ctx,
            entryHead(ctx, { title: x.title.trim(), org: x.company.trim(), location: x.location.trim(), dates: dateRange(x.startDate, x.endDate, x.current) }, i ? gap : 0),
            x.bullets,
          ),
        );

    case 'education':
      return data.education
        .filter((x) => x.degree.trim() || x.school.trim())
        .flatMap((x, i) =>
          withBullets(
            ctx,
            entryHead(ctx, { title: x.degree.trim(), org: x.school.trim(), location: x.location.trim(), dates: dateRange(x.startDate, x.endDate), extraRight: x.grade.trim() }, i ? gap : 0),
            x.bullets,
          ),
        );

    case 'skills': {
      const groups = data.skills.filter((g) => g.items.some((s) => s.trim()));
      const items = (g: { items: string[] }) => g.items.map((s) => s.trim()).filter(Boolean);
      const named = groups.some((g) => g.name.trim());
      if (!named || t.skills === 'inline') return [para(groups.flatMap(items).join('  •  '))];
      if (t.skills === 'table') return groups.map((g) => labelValue(ctx, g.name.trim(), items(g).join(', ')));
      return groups.map(
        (g) =>
          new Paragraph({
            children: [...(g.name.trim() ? [run(`${g.name.trim()}: `, { bold: true })] : []), run(items(g).join(', '))],
            spacing: { after: 40 },
          }),
      );
    }

    case 'projects':
      return data.projects
        .filter((p) => p.name.trim() || p.description.trim() || cleanLines(p.bullets).length)
        .flatMap((p, i) => {
          const head: Paragraph[] = [];
          const left: ParagraphChild[] = [run(p.name.trim(), { bold: true })];
          if (p.role.trim()) left.push(run(` — ${p.role.trim()}`, { italics: true }));
          head.push(rowPara(ctx, left, dateRange(p.startDate, p.endDate), {}, { before: i ? gap : 0 }));
          const meta: ParagraphChild[] = [];
          if (p.tech.trim()) meta.push(run(p.tech.trim(), { italics: true, color: MUTED }));
          if (p.url.trim()) {
            if (meta.length) meta.push(run('  ·  ', { color: MUTED }));
            meta.push(new ExternalHyperlink({ link: hrefFor(p.url), children: [run(displayUrl(p.url), { italics: true, color: MUTED })] }));
          }
          if (meta.length) head.push(new Paragraph({ children: meta, keepNext: true }));
          if (p.description.trim()) head.push(para(p.description.replace(/\s*\n\s*/g, ' ').trim()));
          return withBullets(ctx, head, p.bullets);
        });

    case 'certifications':
      return data.certifications
        .filter((c) => c.name.trim())
        .map((c) => rowPara(ctx, [run(c.name.trim(), { bold: true }), ...(c.issuer.trim() ? [run(` — ${c.issuer.trim()}`)] : [])], c.date.trim(), {}, { keepNext: false }));

    case 'awards':
      return data.awards
        .filter((a) => a.title.trim())
        .flatMap((a) => {
          const out = [rowPara(ctx, [run(a.title.trim(), { bold: true }), ...(a.issuer.trim() ? [run(` — ${a.issuer.trim()}`)] : [])], a.date.trim(), {}, { keepNext: !!a.description.trim() })];
          if (a.description.trim()) out.push(para(a.description.trim(), { color: MUTED }));
          return out;
        });

    case 'languages':
      return [
        para(
          data.languages
            .filter((l) => l.name.trim())
            .map((l) => (l.level.trim() ? `${l.name.trim()} (${l.level.trim()})` : l.name.trim()))
            .join('  •  '),
        ),
      ];

    case 'personal':
      return data.basics.details.filter((d) => d.label.trim() && d.value.trim()).map((d) => labelValue(ctx, d.label.trim(), d.value.trim()));

    case 'references': {
      const refs = data.references.filter((r) => r.name.trim());
      if (!refs.length) return [para('Available upon request.')];
      return refs.flatMap((r, i) => {
        const lines = [r.title, r.organization, r.email, r.phone].map((s) => s.trim()).filter(Boolean);
        return [
          new Paragraph({ children: [run(r.name.trim(), { bold: true })], keepNext: true, spacing: { before: i ? 120 : 0 } }),
          ...lines.map((l, j) => new Paragraph({ children: [run(l, { color: MUTED })], keepNext: j < lines.length - 1 })),
        ];
      });
    }

    case 'declaration': {
      const d = data.declaration;
      const sig = d.signature.trim() || data.basics.name.trim();
      const left = [d.place.trim() ? `Place: ${d.place.trim()}` : '', d.date.trim() ? `Date: ${d.date.trim()}` : ''].filter(Boolean);
      const out = [new Paragraph({ children: [run(d.text.replace(/\s*\n\s*/g, ' ').trim())], alignment: ctx.justify ? AlignmentType.JUSTIFIED : AlignmentType.LEFT, keepNext: true, spacing: { after: 240 } })];
      const rows = Math.max(left.length, sig ? 1 : 0);
      for (let i = 0; i < rows; i++) {
        const isLast = i === rows - 1;
        out.push(
          new Paragraph({
            children: [run(left[i] || '', { color: MUTED }), ...(isLast && sig ? [run(`\t${sig}`, { bold: true })] : [])],
            tabStops: rightTab(ctx),
            keepNext: !isLast,
          }),
        );
      }
      return out;
    }

    default: {
      const cs = data.customSections.find((c) => `custom:${c.id}` === k);
      if (!cs) return [];
      return cs.items
        .filter((it) => it.heading.trim() || cleanLines(it.bullets).length)
        .flatMap((it, i) => {
          const head: Paragraph[] = [];
          if (it.heading.trim()) {
            head.push(rowPara(ctx, [run(it.heading.trim(), { bold: true })], it.date.trim(), {}, { before: i ? gap : 0 }));
            if (it.subheading.trim()) head.push(new Paragraph({ children: [run(it.subheading.trim(), { italics: true, color: MUTED })], keepNext: true }));
          }
          return withBullets(ctx, head, it.bullets);
        });
    }
  }
}

function header(ctx: DCtx, data: ResumeData): Paragraph[] {
  const { t } = ctx;
  const b = data.basics;
  const band = t.header === 'band';
  const align = t.header === 'centered' ? AlignmentType.CENTER : AlignmentType.LEFT;
  const onBand = isDark('#' + ctx.accent) ? 'FFFFFF' : INK;
  const onBandSoft = isDark('#' + ctx.accent) ? 'E6EAF0' : MUTED;
  const nameColor = band ? onBand : t.accentName ? ctx.accent : INK;
  const headlineColor = band ? onBandSoft : t.sectionTitle === 'accent-rule' ? ctx.accent : MUTED;
  const contactColor = band ? onBandSoft : MUTED;
  const sepText = t.id === 'classic' || t.id === 'simple' ? '  |  ' : '  •  ';

  const bandProps = band
    ? {
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: ctx.accent },
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: ctx.accent, space: 10 },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: ctx.accent, space: 10 },
          left: { style: BorderStyle.SINGLE, size: 4, color: ctx.accent, space: 10 },
          right: { style: BorderStyle.SINGLE, size: 4, color: ctx.accent, space: 10 },
        },
      }
    : {};

  const out: Paragraph[] = [];
  const name = b.name.trim();
  if (name) {
    out.push(
      new Paragraph({
        alignment: align,
        children: [
          run(t.nameUppercase ? name.toUpperCase() : name, {
            bold: true,
            size: ctx.size(t.nameSize),
            color: nameColor,
            font: t.fonts.name === t.fonts.body ? ctx.body : ctx.heading,
            characterSpacing: Math.round(t.nameLetterSpacing * 20),
          }),
        ],
        spacing: { after: 40 },
        ...bandProps,
      }),
    );
  }
  if (b.headline.trim()) {
    out.push(
      new Paragraph({
        alignment: align,
        children: [run(b.headline.trim(), { size: ctx.size(t.baseSize + 1.6), color: headlineColor, font: ctx.heading })],
        spacing: { after: 60 },
        ...bandProps,
      }),
    );
  }
  const contacts = contactItems(b);
  // One line when it fits; otherwise personal details then web links.
  const fontPt = t.baseSize - 0.6;
  const est = contacts.reduce((w, c) => w + c.text.length * fontPt * 0.52, 0) + Math.max(0, contacts.length - 1) * fontPt * 2;
  let lines: (typeof contacts)[] = contacts.length ? [contacts] : [];
  if (contacts.length > 1 && est > (ctx.contentWidth / 20) * 0.95) {
    const personal = contacts.filter((c) => c.kind === 'email' || c.kind === 'phone' || c.kind === 'location');
    lines = [personal, contacts.filter((c) => !personal.includes(c))].filter((l) => l.length);
  }
  lines.forEach((line, li) => {
    const last = li === lines.length - 1;
    const children: ParagraphChild[] = [];
    line.forEach((c, i) => {
      if (i > 0) children.push(run(sepText, { color: contactColor, size: ctx.size(fontPt) }));
      const r = run(c.text, { color: contactColor, size: ctx.size(fontPt) });
      children.push(c.href && c.kind !== 'phone' ? new ExternalHyperlink({ link: c.href, children: [r] }) : r);
    });
    out.push(
      new Paragraph({
        alignment: align,
        children,
        spacing: { after: last && !band ? 80 : 0 },
        ...(band
          ? bandProps
          : last && t.header === 'centered' && (t.sectionTitle === 'rule' || t.sectionTitle === 'double-rule')
            ? { border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ctx.headingColor, space: 8 } } }
            : {}),
      }),
    );
  });
  return out;
}

export async function renderCvDocx(data: ResumeData): Promise<Buffer> {
  const t = getTemplate(data.settings.template);
  const accentHex = resolveAccent(t.id, data.settings.accent);
  const accent = hex(accentHex);
  const blackish = accent === '111111' || accent === '000000';
  const scale = data.settings.fontScale || 1;
  const letter = data.settings.paper === 'LETTER';
  const pageW = letter ? 12240 : 11906;
  const pageH = letter ? 15840 : 16838;
  const mx = Math.round(t.margin.x * 20);
  const my = Math.round(t.margin.y * 20);

  const ctx: DCtx = {
    t,
    accent,
    headingColor: blackish ? INK : accent,
    body: t.docxFonts.body,
    heading: t.docxFonts.heading,
    size: (pt) => Math.round(pt * scale * 2),
    contentWidth: pageW - mx * 2,
    justify: t.id === 'classic' || t.id === 'executive',
  };

  const children: Paragraph[] = [...header(ctx, data)];
  for (const k of visibleSections(data)) {
    const body = sectionParas(ctx, data, k);
    if (!body.length) continue;
    children.push(sectionHeading(ctx, sectionTitle(data, k)), ...body);
  }

  const name = data.basics.name.trim();
  const doc = new Document({
    creator: 'myCVpal',
    title: name ? `${name} — CV` : 'Curriculum Vitae',
    description: data.basics.headline || 'Curriculum Vitae',
    keywords: data.skills.flatMap((g) => g.items).slice(0, 40).join(', '),
    styles: {
      default: {
        document: {
          run: { font: ctx.body, size: ctx.size(t.baseSize), color: INK },
          paragraph: { spacing: { line: Math.round(240 * Math.min(1.25, t.lineHeight * 0.88)) } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: 'cv-bullets',
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '•',
              alignment: AlignmentType.LEFT,
              style: {
                paragraph: { indent: { left: 300, hanging: 220 } },
                run: { color: blackish || t.id === 'classic' || t.id === 'simple' ? INK : accent },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: pageW, height: pageH },
            margin: { top: my, bottom: my, left: mx, right: mx },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
