/**
 * Generates the static CV assets served from /public:
 *   - public/cv-templates/<template>.jpg       template thumbnails (builder + gallery)
 *   - public/templates/free/<id>.docx + .jpg   free Word CV library
 *
 * Usage: npm run cv:assets   (needs `pdftoppm` from poppler-utils)
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { renderCvPdf } from '../lib/cv/pdf/render-server';
import { renderCvDocx } from '../lib/cv/docx';
import { SAMPLES, BLANK_SAMPLE } from '../lib/cv/samples';
import { CV_TEMPLATES } from '../lib/cv/templates';
import { FREE_LIBRARY } from '../lib/cv/library';
import type { ResumeData } from '../lib/cv/schema';

const ROOT = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-assets-'));

function withTemplate(data: ResumeData, template: string): ResumeData {
  return { ...data, settings: { ...data.settings, template, accent: '' } };
}

async function thumbnail(data: ResumeData, outJpg: string, width = 640) {
  const pdfPath = path.join(tmp, `${path.basename(outJpg, '.jpg')}.pdf`);
  fs.writeFileSync(pdfPath, await renderCvPdf({ data }));
  const stem = outJpg.replace(/\.jpg$/, '');
  execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=84,optimize=y', '-f', '1', '-l', '1', '-singlefile', '-scale-to-x', String(width), '-scale-to-y', '-1', '-aa', 'yes', '-aaVector', 'yes', pdfPath, stem]);
}

async function main() {
  const tplDir = path.join(ROOT, 'public', 'cv-templates');
  const libDir = path.join(ROOT, 'public', 'templates', 'free');
  fs.mkdirSync(tplDir, { recursive: true });
  fs.mkdirSync(libDir, { recursive: true });

  // Templates with no sample of their own get a fitting example person.
  const SAMPLE_FOR: Record<string, string> = { nova: 'sales-marketing', horizon: 'software-engineer', aurora: 'nurse' };
  for (const t of CV_TEMPLATES) {
    const sample = SAMPLES.find((s) => s.id === SAMPLE_FOR[t.id]) ?? SAMPLES.find((s) => s.template === t.id) ?? SAMPLES[0];
    await thumbnail(withTemplate(sample.data, t.id), path.join(tplDir, `${t.id}.jpg`));
    console.log('thumbnail', t.id, '←', sample.id);
  }

  for (const item of FREE_LIBRARY) {
    const base = item.sample === 'blank' ? BLANK_SAMPLE : SAMPLES.find((s) => s.id === item.sample)?.data;
    if (!base) throw new Error(`Unknown sample ${item.sample}`);
    const data = withTemplate(base, item.template);
    fs.writeFileSync(path.join(libDir, `${item.id}.docx`), await renderCvDocx(data));
    await thumbnail(data, path.join(libDir, `${item.id}.jpg`), 520);
    console.log('library', item.id);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
