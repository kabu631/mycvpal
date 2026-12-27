import { NextRequest, NextResponse } from 'next/server';
import { getEntitlements } from '@/lib/entitlements';
import { normalizeResume, safeFileName } from '@/lib/cv/schema';
import { getTemplate } from '@/lib/cv/templates';
import { planFor } from '@/lib/cv/plans';
import { renderCvPdf } from '@/lib/cv/pdf/render-server';
import { renderCvDocx } from '@/lib/cv/docx';
import { renderCvLatex } from '@/lib/cv/latex';
import { renderCvText } from '@/lib/cv/text';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Format = 'pdf' | 'docx' | 'tex' | 'txt';

const MIME: Record<Format, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  tex: 'application/x-tex; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
};

function upgrade(message: string) {
  return NextResponse.json({ error: message, upgrade: true }, { status: 402 });
}

export async function POST(req: NextRequest) {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Please sign in to download your CV.' }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const format: Format = ['pdf', 'docx', 'tex', 'txt'].includes(body?.format) ? body.format : 'pdf';
  const data = normalizeResume(body?.data);
  const template = getTemplate(data.settings.template);
  const plan = planFor(ent.isPro);

  if (template.tier === 'pro' && !plan.proTemplates) {
    return upgrade(`The ${template.name} template is part of myCVpal Pro. Upgrade to download it, or switch to a free template (Classic, Simple ATS or Nova).`);
  }
  if (format === 'docx' && !plan.docx) return upgrade('Word (.docx) export is a Pro feature. Free accounts can download PDF.');
  if (format === 'tex' && !plan.latex) return upgrade('LaTeX / Overleaf export is a Pro feature. Free accounts can download PDF.');

  const base = `${safeFileName(data.basics.name, 'My')}_CV`;
  try {
    let bytes: Buffer | string;
    if (format === 'pdf') bytes = await renderCvPdf({ data, footerNote: plan.pdfFooter || undefined });
    else if (format === 'docx') bytes = await renderCvDocx(data);
    else if (format === 'tex') bytes = renderCvLatex(data);
    else bytes = renderCvText(data);

    const payload = typeof bytes === 'string' ? Buffer.from(bytes, 'utf-8') : bytes;
    return new NextResponse(new Uint8Array(payload), {
      status: 200,
      headers: {
        'Content-Type': MIME[format],
        'Content-Disposition': `attachment; filename="${base}.${format}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('CV export failed:', err);
    return NextResponse.json({ error: 'Could not generate the file. Please try again.' }, { status: 500 });
  }
}
