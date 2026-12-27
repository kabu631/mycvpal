/** Plain-text rendering of a CV — what an ATS "sees". Used for the scanner hand-off and saved records. */
import { ResumeData, SectionKey, visibleSections, sectionTitle, contactItems, dateRange, cleanLines } from './schema';

function sectionText(data: ResumeData, k: SectionKey): string[] {
  const out: string[] = [];
  const bullets = (b: string[]) => cleanLines(b).map((l) => `• ${l}`);
  const join = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(', ');
  switch (k) {
    case 'summary':
      out.push(data.basics.summary.trim());
      break;
    case 'experience':
      for (const x of data.experience) {
        if (!x.title.trim() && !x.company.trim()) continue;
        out.push(`${[x.title.trim(), x.company.trim()].filter(Boolean).join(' — ')}${x.location.trim() ? `, ${x.location.trim()}` : ''}  (${dateRange(x.startDate, x.endDate, x.current)})`);
        out.push(...bullets(x.bullets), '');
      }
      break;
    case 'education':
      for (const x of data.education) {
        if (!x.degree.trim() && !x.school.trim()) continue;
        out.push(`${[x.degree.trim(), x.school.trim()].filter(Boolean).join(' — ')}${x.location.trim() ? `, ${x.location.trim()}` : ''}  (${dateRange(x.startDate, x.endDate)})`);
        if (x.grade.trim()) out.push(x.grade.trim());
        out.push(...bullets(x.bullets), '');
      }
      break;
    case 'skills':
      for (const g of data.skills) {
        const items = g.items.map((s) => s.trim()).filter(Boolean);
        if (items.length) out.push(`${g.name.trim() ? `${g.name.trim()}: ` : ''}${items.join(', ')}`);
      }
      break;
    case 'projects':
      for (const p of data.projects) {
        if (!p.name.trim()) continue;
        out.push(`${p.name.trim()}${p.role.trim() ? ` — ${p.role.trim()}` : ''}`);
        if (p.tech.trim() || p.url.trim()) out.push(join(p.tech, p.url));
        if (p.description.trim()) out.push(p.description.trim());
        out.push(...bullets(p.bullets), '');
      }
      break;
    case 'certifications':
      for (const c of data.certifications) if (c.name.trim()) out.push(`• ${join(c.name, c.issuer, c.date)}`);
      break;
    case 'awards':
      for (const a of data.awards) if (a.title.trim()) out.push(`• ${join(a.title, a.issuer, a.date)}${a.description.trim() ? ` — ${a.description.trim()}` : ''}`);
      break;
    case 'languages':
      out.push(data.languages.filter((l) => l.name.trim()).map((l) => (l.level.trim() ? `${l.name.trim()} (${l.level.trim()})` : l.name.trim())).join(', '));
      break;
    case 'personal':
      for (const d of data.basics.details) if (d.label.trim() && d.value.trim()) out.push(`${d.label.trim()}: ${d.value.trim()}`);
      break;
    case 'references': {
      const refs = data.references.filter((r) => r.name.trim());
      if (!refs.length) out.push('Available upon request.');
      for (const r of refs) out.push(join(r.name, r.title, r.organization, r.email, r.phone));
      break;
    }
    case 'declaration':
      out.push(data.declaration.text.trim());
      break;
    default: {
      const cs = data.customSections.find((c) => `custom:${c.id}` === k);
      for (const it of cs?.items ?? []) {
        if (it.heading.trim()) out.push(`${it.heading.trim()}${it.date.trim() ? ` (${it.date.trim()})` : ''}`);
        if (it.subheading.trim()) out.push(it.subheading.trim());
        out.push(...bullets(it.bullets));
      }
    }
  }
  return out;
}

export function renderCvText(data: ResumeData): string {
  const b = data.basics;
  const lines: string[] = [];
  if (b.name.trim()) lines.push(b.name.trim().toUpperCase());
  if (b.headline.trim()) lines.push(b.headline.trim());
  const contacts = contactItems(b).map((c) => c.text);
  if (contacts.length) lines.push(contacts.join(' | '));
  for (const k of visibleSections(data)) {
    lines.push('', sectionTitle(data, k).toUpperCase());
    lines.push(...sectionText(data, k));
  }
  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
