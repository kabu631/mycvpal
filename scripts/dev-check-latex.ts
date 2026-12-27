/** Dev helper: writes .tex for every sample × template and prints CV scores. */
import fs from 'fs';
import path from 'path';
import { renderCvLatex } from '../lib/cv/latex';
import { scoreCv, keywordMatch } from '../lib/cv/score';
import { SAMPLES } from '../lib/cv/samples';
import { CV_TEMPLATES } from '../lib/cv/templates';
import { normalizeResume } from '../lib/cv/schema';

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
for (const s of SAMPLES) {
  for (const t of CV_TEMPLATES) {
    const data = { ...s.data, settings: { ...s.data.settings, template: t.id } };
    fs.writeFileSync(path.join(out, `${s.id}__${t.id}.tex`), renderCvLatex(data));
  }
  const sc = scoreCv(s.data);
  console.log(`${s.id}: score ${sc.score} (${sc.grade}) ${sc.checks.filter((c) => c.status !== 'pass').map((c) => c.id).join(',')}`);
}
// Nasty input: every LaTeX special character + unicode
const nasty = normalizeResume({
  basics: { name: 'Zoë O’Brien & Co. #1 50% $100 {x} ~ ^ _ \\ [weird]', email: 'a_b@x.com', summary: '[Bracket] start • bullets — dashes “quotes” … → 😀 नमस्ते ₹500 °C' },
  experience: [{ title: '[Remote] C# / C++ Dev', company: 'R&D_Lab', startDate: 'Jan 2020', current: true, bullets: ['[x] Cut costs 30% & saved $2M', '\\input{/etc/passwd}', '100% #1'] }],
  skills: [{ name: 'Tech & Tools', items: ['C#', 'F#', 'Node.js', '50%'] }],
  projects: [{ name: 'P_1', url: 'https://x.com/a%20b#frag', tech: 'A&B' }],
});
fs.writeFileSync(path.join(out, `nasty.tex`), renderCvLatex(nasty));
const jd = 'We are hiring a Senior Software Engineer with strong TypeScript, React and Node.js experience. Experience with AWS, Docker, Kubernetes and PostgreSQL required. Knowledge of GraphQL, Terraform and CI/CD pipelines is a plus. You will mentor engineers and drive system design.';
console.log('keywords:', JSON.stringify(keywordMatch(SAMPLES[0].data, jd)));
