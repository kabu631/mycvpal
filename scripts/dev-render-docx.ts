/** Dev helper: render sample DOCX files.  npx tsx scripts/dev-render-docx.ts <outDir> */
import fs from 'fs';
import path from 'path';
import { renderCvDocx } from '../lib/cv/docx';
import { SAMPLES } from '../lib/cv/samples';
import { CV_TEMPLATES } from '../lib/cv/templates';

async function main() {
  const out = process.argv[2] || 'tmp-docx';
  fs.mkdirSync(out, { recursive: true });
  const sample = SAMPLES.find((s) => s.id === (process.argv[3] || 'software-engineer'))!;
  for (const t of CV_TEMPLATES) {
    const data = { ...sample.data, settings: { ...sample.data.settings, template: t.id, accent: '' } };
    fs.writeFileSync(path.join(out, `${sample.id}__${t.id}.docx`), await renderCvDocx(data));
    console.log('ok', t.id);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
