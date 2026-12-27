import React from 'react';
import { Document, Page, Text, View, Link, Image, Svg, Path, Circle, Rect } from '@react-pdf/renderer';
import {
  ResumeData,
  SectionKey,
  ContactItem,
  visibleSections,
  sectionTitle,
  contactItems,
  dateRange,
  cleanLines,
  displayUrl,
  hrefFor,
} from '../schema';
import { getTemplate, resolveAccent, tint, isDark, CvTemplate } from '../templates';

type Style = Record<string, any>;

export interface CvDocumentProps {
  data: ResumeData;
  /** Large faint diagonal text on every page (used for locked-template previews). */
  watermark?: string;
  /** Small line at the bottom of each page (free-plan exports). */
  footerNote?: string;
  /** Show "Your Name" etc. when fields are empty (live preview only). */
  placeholders?: boolean;
}

const INK = '#1B1D21';

/**
 * Letter-spacing ceiling. Wider tracking makes PDF text extractors (and so
 * ATS parsers) see each letter as a separate word: WORK EXPERIENCE came out
 * as "WO R K E X P E R I E N C E". Keep tracking under TRACK_MAX em.
 */
const TRACK_MAX = 0.045;
function track(spacing: number, fontSize: number): number {
  return Math.min(spacing, fontSize * TRACK_MAX);
}
const MUTED = '#4B515B';

interface Ctx {
  t: CvTemplate;
  accent: string;
  fs: (n: number) => number;
  /** Colour for headings: near-black when the accent is black. */
  headingColor: string;
  bulletColor: string;
}

// ─── Small building blocks ───────────────────────────────────────────────────

function SectionTitle({ ctx, title }: { ctx: Ctx; title: string }) {
  const { t, accent, fs } = ctx;
  const text = t.sectionTitleUppercase ? title.toUpperCase() : title;
  const base: Style = {
    fontFamily: t.fonts.heading,
    fontWeight: 700,
    fontSize: fs(t.sectionTitleSize),
    letterSpacing: track(t.sectionTitleLetterSpacing, fs(t.sectionTitleSize)),
    color: ctx.headingColor,
    lineHeight: 1.2,
  };
  const wrap: Style = { marginTop: t.sectionGap, marginBottom: 5 };

  switch (t.sectionTitle) {
    case 'rule':
      return (
        <View style={{ ...wrap, borderBottomWidth: 0.8, borderBottomColor: ctx.headingColor, paddingBottom: 2.5 }}>
          <Text style={base}>{text}</Text>
        </View>
      );
    case 'accent-rule':
      return (
        <View style={{ ...wrap, borderBottomWidth: 0.7, borderBottomColor: '#D5D9DF', paddingBottom: 2.5 }}>
          <Text style={{ ...base, color: accent }}>{text}</Text>
        </View>
      );
    case 'bar':
      return (
        <View style={{ ...wrap, flexDirection: 'row', alignItems: 'stretch' }}>
          <View style={{ width: 3.5, backgroundColor: accent, marginRight: 7, borderRadius: 1 }} />
          <Text style={{ ...base, color: ctx.headingColor, paddingVertical: 1 }}>{text}</Text>
        </View>
      );
    case 'line-after':
      return (
        <View style={{ ...wrap, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ ...base, color: accent }}>{text}</Text>
          <View style={{ flexGrow: 1, borderBottomWidth: 0.7, borderBottomColor: tint(accent, 0.55), marginLeft: 8 }} />
        </View>
      );
    case 'shaded':
      return (
        <View style={{ ...wrap, backgroundColor: tint(accent, 0.87), paddingVertical: 2.5, paddingHorizontal: 6 }}>
          <Text style={{ ...base, color: accent }}>{text}</Text>
        </View>
      );
    case 'double-rule':
    default:
      return (
        <View style={wrap}>
          <Text style={{ ...base, color: accent, paddingBottom: 2 }}>{text}</Text>
          <View style={{ borderBottomWidth: 1.1, borderBottomColor: accent }} />
          <View style={{ borderBottomWidth: 0.4, borderBottomColor: accent, marginTop: 1.2 }} />
        </View>
      );
  }
}

/** A row with content on the left and a right-aligned date/location. */
function Row({ left, right, style, rightStyle }: { left: React.ReactNode; right?: string; style?: Style; rightStyle?: Style }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', ...style }}>
      <View style={{ flexGrow: 1, flexShrink: 1, paddingRight: right ? 8 : 0 }}>{left}</View>
      {right ? <Text style={{ flexShrink: 0, textAlign: 'right', ...rightStyle }}>{right}</Text> : null}
    </View>
  );
}

// ─── Chips, icons, photo ─────────────────────────────────────────────────────

/** Skill tags. Each tag is its own text box, so extraction yields one skill per line. */
function Chips({ ctx, items, style }: { ctx: Ctx; items: string[]; style: { bg: string; fg: string; border: string } }) {
  const size = ctx.fs(ctx.t.baseSize - 0.9);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: -3 }}>
      {items.map((s, i) => (
        <View
          key={`${s}-${i}`}
          wrap={false}
          style={{
            backgroundColor: style.bg,
            borderWidth: 0.6,
            borderColor: style.border,
            borderRadius: 3,
            paddingHorizontal: 5,
            paddingVertical: 1.6,
            marginRight: 3.5,
            marginBottom: 3.5,
          }}
        >
          <Text style={{ fontSize: size, color: style.fg, lineHeight: 1.25 }}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

/** Line icons (Lucide-style paths, 24px grid). Decorative only, never carry text. */
function Icon({ kind, color, size }: { kind: ContactItem['kind']; color: string; size: number }) {
  const p = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let body: React.ReactNode;
  switch (kind) {
    case 'email':
      body = (
        <>
          <Rect x="2" y="4" width="20" height="16" rx="2" {...p} />
          <Path d="M22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" {...p} />
        </>
      );
      break;
    case 'phone':
      body = (
        <Path
          d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
          {...p}
        />
      );
      break;
    case 'location':
      body = (
        <>
          <Path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" {...p} />
          <Circle cx="12" cy="10" r="3" {...p} />
        </>
      );
      break;
    case 'linkedin':
      body = (
        <>
          <Path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" {...p} />
          <Rect x="2" y="9" width="4" height="12" {...p} />
          <Circle cx="4" cy="4" r="2" {...p} />
        </>
      );
      break;
    case 'github':
      body = (
        <>
          <Path d="M16 18l6-6-6-6" {...p} />
          <Path d="M8 6l-6 6 6 6" {...p} />
        </>
      );
      break;
    default:
      body = (
        <>
          <Circle cx="12" cy="12" r="10" {...p} />
          <Path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" {...p} />
          <Path d="M2 12h20" {...p} />
        </>
      );
  }
  return (
    <Svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
      {body}
    </Svg>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] || '' : '';
  return (first + last).toUpperCase();
}

/** The photo when the user added one and switched it on; otherwise a monogram. */
function Portrait({ ctx, data, size, ring, fill, ink }: { ctx: Ctx; data: ResumeData; size: number; ring: string; fill: string; ink: string }) {
  const shape = ctx.t.photo === 'rounded' ? size * 0.16 : size / 2;
  const photo = data.settings.showPhoto ? data.basics.photo : '';
  if (photo) {
    return (
      <View style={{ width: size, height: size, borderRadius: shape, borderWidth: 2, borderColor: ring, overflow: 'hidden' }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={photo} style={{ width: size - 4, height: size - 4, objectFit: 'cover', borderRadius: shape }} />
      </View>
    );
  }
  const text = initials(data.basics.name);
  if (!text) return null;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: shape,
        borderWidth: 1.2,
        borderColor: ring,
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: ctx.t.fonts.name, fontWeight: 700, fontSize: size * 0.34, color: ink, letterSpacing: 1 }}>{text}</Text>
    </View>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

interface Palette {
  text: string;
  muted: string;
  heading: string;
  rule: string;
  chip: { bg: string; fg: string; border: string };
  dotOn: string;
  dotOff: string;
}

function sidebarPalette(t: CvTemplate, accent: string): Palette {
  if (t.sidebar?.tone === 'dark') {
    // Keep a dark sidebar dark even if the user picks a light accent.
    const base = isDark(accent) ? accent : '#1E293B';
    return {
      text: '#FFFFFF',
      muted: tint(base, 0.72),
      heading: '#FFFFFF',
      rule: tint(base, 0.3),
      chip: { bg: tint(base, 0.14), fg: '#FFFFFF', border: tint(base, 0.24) },
      dotOn: '#FFFFFF',
      dotOff: tint(base, 0.3),
    };
  }
  return {
    text: INK,
    muted: MUTED,
    heading: accent,
    rule: tint(accent, 0.7),
    chip: { bg: '#FFFFFF', fg: INK, border: tint(accent, 0.72) },
    dotOn: accent,
    dotOff: tint(accent, 0.75),
  };
}

export function sidebarFill(t: CvTemplate, accent: string): string {
  if (t.sidebar?.tone === 'dark') return isDark(accent) ? accent : '#1E293B';
  return tint(accent, 0.93);
}

/** Maps common level words / CEFR codes to 1–5 dots. */
function languageDots(level: string): number | null {
  const l = level.toLowerCase();
  if (/native|mother|bilingual|c2/.test(l)) return 5;
  if (/fluent|proficient|c1|full professional/.test(l)) return 4;
  if (/advanced|upper|b2|professional/.test(l)) return 4;
  if (/intermediate|conversational|b1|limited working/.test(l)) return 3;
  if (/basic|elementary|beginner|a1|a2/.test(l)) return 2;
  return null;
}

function SidebarTitle({ ctx, pal, title }: { ctx: Ctx; pal: Palette; title: string }) {
  return (
    <View style={{ marginTop: 16, marginBottom: 6, borderBottomWidth: 0.6, borderBottomColor: pal.rule, paddingBottom: 3 }}>
      <Text
        style={{
          fontFamily: ctx.t.fonts.heading,
          fontWeight: 700,
          fontSize: ctx.fs(8.6),
          letterSpacing: track(0.9, ctx.fs(8.6)),
          color: pal.heading,
        }}
      >
        {title.toUpperCase()}
      </Text>
    </View>
  );
}

function sidebarBlocks(ctx: Ctx, pal: Palette, data: ResumeData, k: SectionKey): React.ReactNode[] {
  const small = { fontSize: ctx.fs(ctx.t.baseSize - 0.6), color: pal.muted };
  const strong = { fontWeight: 700, color: pal.text };
  switch (k) {
    case 'skills': {
      const groups = data.skills.filter((g) => g.items.some((s) => s.trim()));
      return groups.map((g) => (
        <View key={g.id} style={{ marginBottom: 6 }} wrap={false}>
          {g.name.trim() ? <Text style={{ ...strong, fontSize: ctx.fs(ctx.t.baseSize - 0.4), marginBottom: 3 }}>{g.name.trim()}</Text> : null}
          <Chips ctx={ctx} items={g.items.map((s) => s.trim()).filter(Boolean)} style={pal.chip} />
        </View>
      ));
    }
    case 'languages':
      return data.languages
        .filter((l) => l.name.trim())
        .map((l) => {
          const dots = languageDots(l.level);
          return (
            <View key={l.id} style={{ marginBottom: 4 }} wrap={false}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={strong}>{l.name.trim()}</Text>
                {dots ? (
                  <View style={{ flexDirection: 'row' }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <View key={n} style={{ width: 4.6, height: 4.6, borderRadius: 2.3, marginLeft: 2.2, backgroundColor: n <= dots ? pal.dotOn : pal.dotOff }} />
                    ))}
                  </View>
                ) : null}
              </View>
              {l.level.trim() ? <Text style={small}>{l.level.trim()}</Text> : null}
            </View>
          );
        });
    case 'certifications':
      return data.certifications
        .filter((c) => c.name.trim())
        .map((c) => (
          <View key={c.id} style={{ marginBottom: 5 }} wrap={false}>
            <Text style={strong}>{c.name.trim()}</Text>
            {[c.issuer.trim(), c.date.trim()].filter(Boolean).length ? <Text style={small}>{[c.issuer.trim(), c.date.trim()].filter(Boolean).join(' · ')}</Text> : null}
          </View>
        ));
    case 'awards':
      return data.awards
        .filter((a) => a.title.trim())
        .map((a) => (
          <View key={a.id} style={{ marginBottom: 5 }} wrap={false}>
            <Text style={strong}>{a.title.trim()}</Text>
            {[a.issuer.trim(), a.date.trim()].filter(Boolean).length ? <Text style={small}>{[a.issuer.trim(), a.date.trim()].filter(Boolean).join(' · ')}</Text> : null}
          </View>
        ));
    case 'education':
      return data.education
        .filter((x) => x.degree.trim() || x.school.trim())
        .map((x) => (
          <View key={x.id} style={{ marginBottom: 6 }} wrap={false}>
            <Text style={strong}>{x.degree.trim() || x.school.trim()}</Text>
            {x.degree.trim() && x.school.trim() ? <Text style={{ color: pal.text }}>{x.school.trim()}</Text> : null}
            <Text style={small}>{[dateRange(x.startDate, x.endDate), x.grade.trim()].filter(Boolean).join(' · ')}</Text>
          </View>
        ));
    case 'personal':
      return data.basics.details
        .filter((d) => d.label.trim() && d.value.trim())
        .map((d) => (
          <View key={d.id} style={{ marginBottom: 4 }} wrap={false}>
            <Text style={small}>{d.label.trim()}</Text>
            <Text style={{ color: pal.text }}>{d.value.trim()}</Text>
          </View>
        ));
    default:
      return [];
  }
}

function SidebarContact({ ctx, pal, data }: { ctx: Ctx; pal: Palette; data: ResumeData }) {
  const items = contactItems(data.basics);
  if (!items.length) return null;
  const size = ctx.fs(ctx.t.baseSize - 0.6);
  return (
    <View>
      <SidebarTitle ctx={ctx} pal={pal} title="Contact" />
      {items.map((c) => (
        <View key={c.kind} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4.5 }} wrap={false}>
          <View style={{ width: 14, paddingTop: 1.2 }}>
            <Icon kind={c.kind} color={pal.heading} size={size + 0.6} />
          </View>
          <Text style={{ fontSize: size, color: pal.text, flexShrink: 1, lineHeight: 1.35 }}>
            {c.href && c.kind !== 'phone' ? (
              <Link src={c.href} style={{ color: pal.text, textDecoration: 'none' }}>
                {c.text}
              </Link>
            ) : (
              c.text
            )}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Sidebar({ ctx, data, keys }: { ctx: Ctx; data: ResumeData; keys: SectionKey[] }) {
  const t = ctx.t;
  const pal = sidebarPalette(t, ctx.accent);
  const dark = t.sidebar?.tone === 'dark';
  return (
    <View style={{ color: pal.text, fontSize: ctx.fs(t.baseSize - 0.3) }}>
      {t.photo ? (
        <View style={{ alignItems: 'center', marginBottom: 4 }}>
          <Portrait
            ctx={ctx}
            data={data}
            size={t.sidebar!.width * 0.52}
            ring={dark ? tint(sidebarFill(t, ctx.accent), 0.35) : '#FFFFFF'}
            fill={dark ? tint(sidebarFill(t, ctx.accent), 0.1) : '#FFFFFF'}
            ink={dark ? '#FFFFFF' : ctx.accent}
          />
        </View>
      ) : null}
      <SidebarContact ctx={ctx} pal={pal} data={data} />
      {keys.map((k) => {
        const blocks = sidebarBlocks(ctx, pal, data, k);
        if (!blocks.length) return null;
        return (
          <View key={k}>
            <View wrap={false}>
              <SidebarTitle ctx={ctx} pal={pal} title={sectionTitle(data, k)} />
              {blocks[0]}
            </View>
            {blocks.slice(1)}
          </View>
        );
      })}
    </View>
  );
}

// ─── Entry layouts ───────────────────────────────────────────────────────────

interface EntryHead {
  title: string;
  org: string;
  location: string;
  dates: string;
  extraRight?: string;
}

function EntryHeader({ ctx, h }: { ctx: Ctx; h: EntryHead }) {
  const { t, accent } = ctx;
  const bold: Style = { fontWeight: 700, fontFamily: t.fonts.body };
  const dateStyle: Style = { color: MUTED, fontStyle: t.entry === 'stacked' ? 'normal' : 'italic' };

  if (t.entry === 'company-first') {
    const first = h.org || h.title;
    const second = h.org ? h.title : '';
    return (
      <View>
        <Row left={<Text style={bold}>{first}</Text>} right={h.location} rightStyle={{ color: MUTED }} />
        {second || h.dates ? (
          <Row left={<Text style={{ fontStyle: 'italic' }}>{second}</Text>} right={h.dates} rightStyle={dateStyle} />
        ) : null}
        {h.extraRight ? <Text style={{ color: MUTED }}>{h.extraRight}</Text> : null}
      </View>
    );
  }

  if (t.entry === 'stacked') {
    const orgLine = [h.org, h.location].filter(Boolean);
    return (
      <View>
        <Row left={<Text style={bold}>{h.title || h.org}</Text>} right={h.dates} rightStyle={dateStyle} />
        {h.title && orgLine.length ? (
          <Row
            left={
              <Text>
                {h.org ? <Text style={{ color: t.accentName || t.sectionTitle === 'accent-rule' ? accent : INK, fontWeight: 700 }}>{h.org}</Text> : null}
                {h.org && h.location ? <Text style={{ color: MUTED }}>{'  ·  '}</Text> : null}
                {h.location ? <Text style={{ color: MUTED }}>{h.location}</Text> : null}
              </Text>
            }
            right={h.extraRight}
            rightStyle={{ color: MUTED }}
          />
        ) : h.extraRight ? (
          <Text style={{ color: MUTED }}>{h.extraRight}</Text>
        ) : null}
      </View>
    );
  }

  // title-company-inline (Classic)
  return (
    <View>
      <Row
        left={
          <Text>
            <Text style={bold}>{h.title || h.org}</Text>
            {h.title && h.org ? (
              <Text>
                {' — '}
                <Text style={{ fontStyle: 'italic' }}>{h.org}</Text>
              </Text>
            ) : null}
          </Text>
        }
        right={h.dates}
        rightStyle={dateStyle}
      />
      {h.location || h.extraRight ? (
        <Row
          left={<Text style={{ fontStyle: 'italic', color: MUTED }}>{h.location}</Text>}
          right={h.extraRight}
          rightStyle={{ color: MUTED }}
        />
      ) : null}
    </View>
  );
}

// ─── Sections ────────────────────────────────────────────────────────────────
// Each section is produced as a flat list of small blocks. The section title is
// glued to the first block (and every entry header to its first bullet) inside
// a non-breaking View, so a heading can never be stranded at the bottom of a
// page while its content starts on the next one.

function BulletRow({ ctx, text }: { ctx: Ctx; text: string }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 1.6 }} wrap={false}>
      <Text style={{ width: ctx.fs(10), color: ctx.bulletColor, paddingLeft: 2 }}>{ctx.t.bullet}</Text>
      <Text style={{ flexGrow: 1, flexShrink: 1 }}>{text}</Text>
    </View>
  );
}

/** Entry header + first bullet (non-breaking), then the remaining bullets. */
function entryBlocks(ctx: Ctx, key: string, head: React.ReactNode, bullets: string[], gapTop: number): React.ReactNode[] {
  const lines = cleanLines(bullets);
  const out: React.ReactNode[] = [
    <View key={`${key}-h`} wrap={false} style={{ marginTop: gapTop }}>
      {head}
      {lines.length ? (
        <View style={{ marginTop: 2.5 }}>
          <BulletRow ctx={ctx} text={lines[0]} />
        </View>
      ) : null}
    </View>,
  ];
  lines.slice(1).forEach((l, i) => out.push(<BulletRow key={`${key}-b${i}`} ctx={ctx} text={l} />));
  return out;
}

function sectionBlocks(ctx: Ctx, data: ResumeData, k: SectionKey): React.ReactNode[] {
  const { t, fs } = ctx;
  const entryGap = Math.max(5, t.sectionGap * 0.55);
  const justify = t.id === 'classic' || t.id === 'executive';
  const paragraphs = (text: string) =>
    text
      .split(/\n{2,}/)
      .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
      .filter(Boolean);

  switch (k) {
    case 'summary':
      return paragraphs(data.basics.summary).map((p, i) => (
        <Text key={`sum${i}`} style={{ textAlign: justify ? 'justify' : 'left', marginTop: i ? 4 : 0 }}>
          {p}
        </Text>
      ));

    case 'experience':
      return data.experience
        .filter((x) => x.title.trim() || x.company.trim() || cleanLines(x.bullets).length)
        .flatMap((x, i) =>
          entryBlocks(
            ctx,
            x.id,
            <EntryHeader
              ctx={ctx}
              h={{ title: x.title.trim(), org: x.company.trim(), location: x.location.trim(), dates: dateRange(x.startDate, x.endDate, x.current) }}
            />,
            x.bullets,
            i === 0 ? 0 : entryGap,
          ),
        );

    case 'education':
      return data.education
        .filter((x) => x.degree.trim() || x.school.trim())
        .flatMap((x, i) =>
          entryBlocks(
            ctx,
            x.id,
            <EntryHeader
              ctx={ctx}
              h={{
                title: x.degree.trim(),
                org: x.school.trim(),
                location: x.location.trim(),
                dates: dateRange(x.startDate, x.endDate),
                extraRight: x.grade.trim(),
              }}
            />,
            x.bullets,
            i === 0 ? 0 : entryGap,
          ),
        );

    case 'skills': {
      const groups = data.skills.filter((g) => g.items.some((s) => s.trim()));
      const named = groups.some((g) => g.name.trim());
      const items = (g: { items: string[] }) => g.items.map((s) => s.trim()).filter(Boolean);
      if (t.skills === 'chips') {
        const chipStyle = { bg: tint(ctx.accent, 0.9), fg: INK, border: tint(ctx.accent, 0.9) };
        if (!named) return [<Chips key="sk" ctx={ctx} items={groups.flatMap(items)} style={chipStyle} />];
        return groups.map((g) => (
          <View key={g.id} style={{ flexDirection: 'row', marginBottom: 3 }} wrap={false}>
            <Text style={{ width: '22%', fontWeight: 700, paddingRight: 8, paddingTop: 1.5 }}>{g.name.trim()}</Text>
            <View style={{ width: '78%' }}>
              <Chips ctx={ctx} items={items(g)} style={chipStyle} />
            </View>
          </View>
        ));
      }
      if (!named || t.skills === 'inline') {
        return [<Text key="sk">{groups.flatMap(items).join('  •  ')}</Text>];
      }
      if (t.skills === 'table') {
        return groups.map((g) => (
          <View key={g.id} style={{ flexDirection: 'row', marginBottom: 2 }} wrap={false}>
            <Text style={{ width: '25%', fontWeight: 700, paddingRight: 8 }}>{g.name.trim()}</Text>
            <Text style={{ width: '75%' }}>{items(g).join(', ')}</Text>
          </View>
        ));
      }
      return groups.map((g) => (
        <Text key={g.id} style={{ marginBottom: 2 }}>
          {g.name.trim() ? <Text style={{ fontWeight: 700 }}>{g.name.trim()}: </Text> : null}
          {items(g).join(', ')}
        </Text>
      ));
    }

    case 'projects':
      return data.projects
        .filter((p) => p.name.trim() || p.description.trim() || cleanLines(p.bullets).length)
        .flatMap((p, i) => {
          const meta: React.ReactNode[] = [];
          if (p.tech.trim()) meta.push(<Text key="t">{p.tech.trim()}</Text>);
          if (p.url.trim()) {
            if (meta.length) meta.push(<Text key="s">{'  ·  '}</Text>);
            meta.push(
              <Link key="u" src={hrefFor(p.url)} style={{ color: MUTED, textDecoration: 'none' }}>
                {displayUrl(p.url)}
              </Link>,
            );
          }
          const head = (
            <View>
              <Row
                left={
                  <Text>
                    <Text style={{ fontWeight: 700 }}>{p.name.trim()}</Text>
                    {p.role.trim() ? <Text style={{ fontStyle: 'italic' }}>{` — ${p.role.trim()}`}</Text> : null}
                  </Text>
                }
                right={dateRange(p.startDate, p.endDate)}
                rightStyle={{ color: MUTED }}
              />
              {meta.length ? <Text style={{ color: MUTED, fontStyle: 'italic', fontSize: fs(t.baseSize - 0.5) }}>{meta}</Text> : null}
              {p.description.trim() ? (
                <Text style={{ marginTop: 1.5, textAlign: justify ? 'justify' : 'left' }}>{p.description.replace(/\s*\n\s*/g, ' ').trim()}</Text>
              ) : null}
            </View>
          );
          return entryBlocks(ctx, p.id, head, p.bullets, i === 0 ? 0 : entryGap);
        });

    case 'certifications':
      return data.certifications
        .filter((c) => c.name.trim())
        .map((c) => (
          <Row
            key={c.id}
            style={{ marginBottom: 2 }}
            left={
              <Text>
                <Text style={{ fontWeight: 700 }}>{c.name.trim()}</Text>
                {c.issuer.trim() ? <Text>{` — ${c.issuer.trim()}`}</Text> : null}
              </Text>
            }
            right={c.date.trim()}
            rightStyle={{ color: MUTED }}
          />
        ));

    case 'awards':
      return data.awards
        .filter((a) => a.title.trim())
        .map((a) => (
          <View key={a.id} style={{ marginBottom: 3 }} wrap={false}>
            <Row
              left={
                <Text>
                  <Text style={{ fontWeight: 700 }}>{a.title.trim()}</Text>
                  {a.issuer.trim() ? <Text>{` — ${a.issuer.trim()}`}</Text> : null}
                </Text>
              }
              right={a.date.trim()}
              rightStyle={{ color: MUTED }}
            />
            {a.description.trim() ? <Text style={{ color: MUTED }}>{a.description.trim()}</Text> : null}
          </View>
        ));

    case 'languages':
      return [
        <Text key="lang">
          {data.languages
            .filter((l) => l.name.trim())
            .map((l) => (l.level.trim() ? `${l.name.trim()} (${l.level.trim()})` : l.name.trim()))
            .join('  •  ')}
        </Text>,
      ];

    case 'personal':
      return data.basics.details
        .filter((d) => d.label.trim() && d.value.trim())
        .map((d) => (
          <View key={d.id} style={{ flexDirection: 'row', marginBottom: 1.5 }} wrap={false}>
            <Text style={{ width: '25%', fontWeight: 700, paddingRight: 8 }}>{d.label.trim()}</Text>
            <Text style={{ width: '75%' }}>{d.value.trim()}</Text>
          </View>
        ));

    case 'references': {
      const refs = data.references.filter((r) => r.name.trim());
      if (!refs.length) return [<Text key="ref">Available upon request.</Text>];
      // Two references per row; each row is kept together.
      const rows: (typeof refs)[] = [];
      for (let i = 0; i < refs.length; i += 2) rows.push(refs.slice(i, i + 2));
      return rows.map((row, ri) => (
        <View key={`refrow${ri}`} style={{ flexDirection: 'row', marginBottom: 6 }} wrap={false}>
          {row.map((r) => (
            <View key={r.id} style={{ width: '50%', paddingRight: 12 }}>
              <Text style={{ fontWeight: 700 }}>{r.name.trim()}</Text>
              {[r.title, r.organization, r.email, r.phone]
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s, i) => (
                  <Text key={i} style={{ color: MUTED }}>
                    {s}
                  </Text>
                ))}
            </View>
          ))}
        </View>
      ));
    }

    case 'declaration': {
      const d = data.declaration;
      const left = [d.place.trim() ? `Place: ${d.place.trim()}` : '', d.date.trim() ? `Date: ${d.date.trim()}` : ''].filter(Boolean);
      const sig = d.signature.trim() || data.basics.name.trim();
      return [
        <View key="decl" wrap={false}>
          <Text style={{ textAlign: justify ? 'justify' : 'left' }}>{d.text.replace(/\s*\n\s*/g, ' ').trim()}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16 }}>
            <View>
              {left.map((s, i) => (
                <Text key={i} style={{ color: MUTED }}>
                  {s}
                </Text>
              ))}
            </View>
            {sig ? <Text style={{ fontWeight: 700 }}>{sig}</Text> : null}
          </View>
        </View>,
      ];
    }

    default: {
      const cs = data.customSections.find((c) => `custom:${c.id}` === k);
      if (!cs) return [];
      return cs.items
        .filter((it) => it.heading.trim() || cleanLines(it.bullets).length)
        .flatMap((it, i): React.ReactNode[] => {
          if (!it.heading.trim()) {
            return cleanLines(it.bullets).map((l, j) => <BulletRow key={`${it.id}-${j}`} ctx={ctx} text={l} />);
          }
          const head = (
            <View>
              <Row left={<Text style={{ fontWeight: 700 }}>{it.heading.trim()}</Text>} right={it.date.trim()} rightStyle={{ color: MUTED }} />
              {it.subheading.trim() ? <Text style={{ fontStyle: 'italic', color: MUTED }}>{it.subheading.trim()}</Text> : null}
            </View>
          );
          return entryBlocks(ctx, it.id, head, it.bullets, i === 0 ? 0 : entryGap);
        });
    }
  }
}

// ─── Header ──────────────────────────────────────────────────────────────────

function Header({ ctx, data, placeholders, hideContacts }: { ctx: Ctx; data: ResumeData; placeholders?: boolean; hideContacts?: boolean }) {
  const { t, accent, fs } = ctx;
  const b = data.basics;
  const name = b.name.trim() || (placeholders ? 'Your Name' : '');

  if (t.header === 'split' || hideContacts) {
    const nameEl = name ? (
      <Text
        style={{
          fontFamily: t.fonts.name,
          fontWeight: 700,
          fontSize: fs(t.nameSize),
          letterSpacing: track(t.nameLetterSpacing, fs(t.nameSize)),
          color: t.accentName ? accent : INK,
          lineHeight: 1.1,
        }}
      >
        {t.nameUppercase ? name.toUpperCase() : name}
      </Text>
    ) : null;
    const headline = b.headline.trim() ? (
      <Text style={{ fontSize: fs(t.baseSize + 2), color: accent, marginTop: 4, fontFamily: t.fonts.heading, fontWeight: hideContacts ? 400 : 700 }}>
        {b.headline.trim()}
      </Text>
    ) : null;
    if (hideContacts) {
      return (
        <View style={{ marginBottom: 2 }}>
          {nameEl}
          {headline}
          <View style={{ width: 34, borderBottomWidth: 2.2, borderBottomColor: accent, marginTop: 9 }} />
        </View>
      );
    }
    const size = fs(t.baseSize - 0.7);
    return (
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flexGrow: 1, flexShrink: 1, paddingRight: 14 }}>
            {nameEl}
            {headline}
          </View>
          <View style={{ flexShrink: 0, maxWidth: '44%' }}>
            {contactItems(b).map((c) => (
              <View key={c.kind} style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 1.6 }} wrap={false}>
                <Text style={{ fontSize: size, color: MUTED, textAlign: 'right', lineHeight: 1.35 }}>
                  {c.href && c.kind !== 'phone' ? (
                    <Link src={c.href} style={{ color: MUTED, textDecoration: 'none' }}>
                      {c.text}
                    </Link>
                  ) : (
                    c.text
                  )}
                </Text>
                <View style={{ width: 12, alignItems: 'flex-end' }}>
                  <Icon kind={c.kind} color={accent} size={size} />
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={{ borderBottomWidth: 0.8, borderBottomColor: tint(accent, 0.6), marginTop: 10 }} />
      </View>
    );
  }
  const band = t.header === 'band';
  const onBand = isDark(accent) ? '#FFFFFF' : INK;
  const onBandSoft = isDark(accent) ? '#E6EAF0' : MUTED;
  const align = t.header === 'centered' ? 'center' : 'left';
  const contacts = contactItems(b);
  const sep = t.id === 'classic' || t.id === 'simple' ? '|' : '•';

  // Keep the contact line on one line when it fits; otherwise put personal
  // details on line 1 and web links on line 2 (never break mid-item).
  const contactSize = fs(t.baseSize - 0.6);
  const pageWidth = data.settings.paper === 'LETTER' ? 612 : 595;
  const available = pageWidth - t.margin.x * 2;
  const estWidth = (items: typeof contacts) =>
    items.reduce((w, c) => w + c.text.length * contactSize * 0.52, 0) + Math.max(0, items.length - 1) * contactSize * 1.9;
  let contactLines: (typeof contacts)[] = contacts.length ? [contacts] : [];
  if (contacts.length > 1 && estWidth(contacts) > available * 0.97) {
    const personal = contacts.filter((c) => c.kind === 'email' || c.kind === 'phone' || c.kind === 'location');
    const links = contacts.filter((c) => !personal.includes(c));
    contactLines = [personal, links].filter((l) => l.length);
  }

  const nameColor = band ? onBand : t.accentName ? accent : INK;
  const headlineColor = band ? onBandSoft : t.sectionTitle === 'accent-rule' ? accent : MUTED;
  const contactColor = band ? onBandSoft : MUTED;

  const inner = (
    <View>
      {name ? (
        <Text
          style={{
            fontFamily: t.fonts.name,
            fontWeight: 700,
            fontSize: fs(t.nameSize),
            letterSpacing: track(t.nameLetterSpacing, fs(t.nameSize)),
            color: nameColor,
            textAlign: align,
            lineHeight: 1.12,
          }}
        >
          {t.nameUppercase ? name.toUpperCase() : name}
        </Text>
      ) : null}
      {b.headline.trim() ? (
        <Text style={{ fontSize: fs(t.baseSize + 1.6), color: headlineColor, textAlign: align, marginTop: 3, fontFamily: t.fonts.heading }}>
          {b.headline.trim()}
        </Text>
      ) : null}
      {contactLines.map((line, li) => (
        <View
          key={li}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            marginTop: li === 0 ? 5 : 1,
          }}
        >
          {line.map((c, i) => (
            <View key={c.kind} style={{ flexDirection: 'row' }} wrap={false}>
              {i > 0 ? <Text style={{ fontSize: contactSize, color: contactColor, marginHorizontal: contactSize * 0.75, lineHeight: 1.45 }}>{sep}</Text> : null}
              <Text style={{ fontSize: contactSize, color: contactColor, lineHeight: 1.45 }}>
                {c.href && c.kind !== 'phone' ? (
                  <Link src={c.href} style={{ color: contactColor, textDecoration: 'none' }}>
                    {c.text}
                  </Link>
                ) : (
                  c.text
                )}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );

  if (band) {
    return (
      <View
        style={{
          backgroundColor: accent,
          marginTop: -t.margin.y,
          marginHorizontal: -t.margin.x,
          paddingHorizontal: t.margin.x,
          paddingTop: t.margin.y * 0.85,
          paddingBottom: 16,
          marginBottom: 2,
        }}
      >
        {inner}
      </View>
    );
  }

  const divider =
    t.header === 'centered' && t.sectionTitle === 'rule' ? 'single' : t.sectionTitle === 'double-rule' ? 'double' : 'none';

  return (
    <View>
      {inner}
      {divider === 'single' ? <View style={{ borderBottomWidth: 0.8, borderBottomColor: ctx.headingColor, marginTop: 8 }} /> : null}
      {divider === 'double' ? (
        <View style={{ marginTop: 8 }}>
          <View style={{ borderBottomWidth: 0.4, borderBottomColor: accent }} />
        </View>
      ) : null}
    </View>
  );
}

// ─── Document ────────────────────────────────────────────────────────────────

export function CvDocument({ data, watermark, footerNote, placeholders }: CvDocumentProps) {
  const t = getTemplate(data.settings.template);
  const accent = resolveAccent(t.id, data.settings.accent);
  const scale = data.settings.fontScale || 1;
  const fs = (n: number) => Math.round(n * scale * 100) / 100;
  const blackish = accent.toLowerCase() === '#111111' || accent.toLowerCase() === '#000000';
  const ctx: Ctx = {
    t,
    accent,
    fs,
    headingColor: blackish ? INK : accent,
    bulletColor: blackish ? INK : t.id === 'classic' || t.id === 'simple' ? INK : accent,
  };

  const sections = visibleSections(data);
  const skills = data.skills.flatMap((g) => g.items).filter((s) => s.trim());
  const name = data.basics.name.trim();

  const renderMain = (keys: SectionKey[]) =>
    keys.map((k) => {
      const blocks = sectionBlocks(ctx, data, k);
      return (
        <View key={k}>
          <View wrap={false}>
            <SectionTitle ctx={ctx} title={sectionTitle(data, k)} />
            {blocks[0]}
          </View>
          {blocks.slice(1)}
        </View>
      );
    });

  const sb = t.sidebar;
  const sideKeys = sb ? sections.filter((k) => sb.sections.includes(k)) : [];
  const mainKeys = sb ? sections.filter((k) => !sb.sections.includes(k)) : sections;
  const pageWidth = data.settings.paper === 'LETTER' ? 612 : 595;
  const sidePad = 18;

  return (
    <Document
      title={name ? `${name} — CV` : 'Curriculum Vitae'}
      author={name || undefined}
      subject={data.basics.headline.trim() || 'Curriculum Vitae'}
      keywords={skills.slice(0, 40).join(', ')}
      creator="myCVpal"
      producer="myCVpal"
      language="en"
    >
      <Page
        size={data.settings.paper === 'LETTER' ? 'LETTER' : 'A4'}
        style={{
          paddingTop: t.margin.y,
          paddingBottom: t.margin.y + (footerNote ? 8 : 0),
          paddingHorizontal: sb ? 0 : t.margin.x,
          fontFamily: t.fonts.body,
          fontSize: fs(t.baseSize),
          lineHeight: t.lineHeight,
          color: INK,
        }}
      >
        {watermark ? (
          <Text
            fixed
            style={{
              position: 'absolute',
              top: '40%',
              left: 0,
              right: 0,
              textAlign: 'center',
              fontSize: 54,
              fontWeight: 700,
              color: accent,
              opacity: 0.09,
              transform: 'rotate(-28deg)',
              fontFamily: 'Inter',
            }}
          >
            {watermark}
          </Text>
        ) : null}

        {sb ? (
          <>
            {/* Sidebar background, repeated on every page. */}
            <View
              fixed
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                [sb.side]: 0,
                width: sb.width,
                backgroundColor: sidebarFill(t, accent),
              }}
            />
            {/* Main column first in the text stream so ATS reads name + experience first. */}
            <View style={{ flexDirection: sb.side === 'left' ? 'row-reverse' : 'row' }}>
              <View style={{ width: pageWidth - sb.width, paddingHorizontal: t.margin.x + 6 }}>
                <Header ctx={ctx} data={data} placeholders={placeholders} hideContacts />
                {renderMain(mainKeys)}
              </View>
              <View style={{ width: sb.width, paddingHorizontal: sidePad }}>
                <Sidebar ctx={ctx} data={data} keys={sideKeys} />
              </View>
            </View>
          </>
        ) : (
          <>
            <Header ctx={ctx} data={data} placeholders={placeholders} />
            {renderMain(sections)}
          </>
        )}

        {footerNote ? (
          <Text
            fixed
            style={{
              position: 'absolute',
              bottom: 14,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontSize: 7,
              color: '#9AA1AC',
              fontFamily: 'Inter',
            }}
          >
            {footerNote}
          </Text>
        ) : null}
      </Page>
    </Document>
  );
}

export default CvDocument;
