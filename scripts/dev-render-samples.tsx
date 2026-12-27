/**
 * Dev helper: renders every sample with every template to a folder so the
 * designs can be reviewed.  Usage: npx tsx scripts/dev-render-samples.tsx <outDir>
 */
import fs from 'fs';
import path from 'path';
import { renderCvPdf } from '../lib/cv/pdf/render-server';
import { SAMPLES } from '../lib/cv/samples';
import { CV_TEMPLATES } from '../lib/cv/templates';

async function main() {
  const out = process.argv[2] || 'tmp-renders';
  fs.mkdirSync(out, { recursive: true });
  const only = process.argv[3];
  for (const sample of SAMPLES) {
    for (const t of CV_TEMPLATES) {
      if (only && only !== 'all' && only !== t.id && only !== sample.id) continue;
      const data = { ...sample.data, settings: { ...sample.data.settings, template: t.id, accent: '' } };
      const t0 = Date.now();
      const buf = await renderCvPdf({ data });
      fs.writeFileSync(path.join(out, `${sample.id}__${t.id}.pdf`), buf);
      console.log(`${sample.id} × ${t.id}: ${buf.length} bytes in ${Date.now() - t0}ms`);
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
