import { NextRequest, NextResponse } from 'next/server';
import { getEntitlements } from '@/lib/entitlements';
import { AiError, aiConfigured } from '@/lib/ai';
import { normalizeResume } from '@/lib/cv/schema';
import { buildCvFromText, improveBullets, improveSummary, tailorCv } from '@/lib/cv/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export async function POST(req: NextRequest) {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  if (!ent.isPro) {
    return NextResponse.json({ error: 'The AI CV writer is part of myCVpal Pro.', upgrade: true }, { status: 402 });
  }
  if (!aiConfigured()) {
    return NextResponse.json({ error: 'The AI writer is not configured on this server yet (missing AI API key).' }, { status: 503 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const targetRole = str(body?.targetRole, 200);
  const jobDescription = str(body?.jobDescription, 8000);

  try {
    switch (body?.action) {
      case 'build': {
        const text = str(body?.text, 20000).trim();
        if (text.length < 40) return NextResponse.json({ error: 'Please paste a bit more about yourself (at least a few lines).' }, { status: 400 });
        const current = body?.current ? normalizeResume(body.current) : undefined;
        return NextResponse.json(await buildCvFromText({ text, targetRole, jobDescription, current }));
      }
      case 'summary': {
        const data = normalizeResume(body?.data);
        return NextResponse.json(await improveSummary({ data, targetRole, jobDescription }));
      }
      case 'bullets': {
        const r = body?.role ?? {};
        const role = {
          title: str(r.title, 160),
          company: str(r.company, 160),
          current: !!r.current,
          bullets: Array.isArray(r.bullets) ? r.bullets.map((b: unknown) => str(b, 600)).slice(0, 15) : [],
        };
        if (!role.title && !role.bullets.some((b: string) => b.trim())) {
          return NextResponse.json({ error: 'Add a job title or a few notes about the role first.' }, { status: 400 });
        }
        return NextResponse.json(await improveBullets({ role, context: str(body?.context, 600), targetRole, jobDescription }));
      }
      case 'tailor': {
        if (jobDescription.trim().length < 80) return NextResponse.json({ error: 'Paste the full job description (at least a few sentences).' }, { status: 400 });
        const data = normalizeResume(body?.data);
        return NextResponse.json(await tailorCv({ data, jobDescription }));
      }
      default:
        return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
    }
  } catch (err) {
    if (err instanceof AiError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('CV AI error:', err);
    return NextResponse.json({ error: 'Something went wrong with the AI writer. Please try again.' }, { status: 500 });
  }
}
