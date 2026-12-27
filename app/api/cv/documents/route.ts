import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getEntitlements } from '@/lib/entitlements';
import { normalizeResume } from '@/lib/cv/schema';
import { planFor } from '@/lib/cv/plans';

export const dynamic = 'force-dynamic';

const NOT_READY = 'Cloud save is not set up on this server yet (database table missing). Your CV is still saved in this browser.';

function dbError(err: unknown) {
  console.error('CvDocument DB error:', err);
  const msg = String((err as any)?.message || '');
  const missingTable = /does not exist|doesn't exist|P2021/i.test(msg) || (err as any)?.code === 'P2021';
  return NextResponse.json({ error: missingTable ? NOT_READY : 'Could not reach the database. Please try again.' }, { status: missingTable ? 503 : 500 });
}

/** List the user's saved CVs (metadata only). */
export async function GET() {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const docs = await prisma.cvDocument.findMany({
      where: { userId: ent.userId! },
      orderBy: { updated_at: 'desc' },
      select: { id: true, title: true, template: true, updated_at: true },
    });
    return NextResponse.json({ documents: docs, limit: planFor(ent.isPro).savedCvs });
  } catch (err) {
    return dbError(err);
  }
}

/** Create or update a saved CV. Body: { id?, data } */
export async function POST(req: NextRequest) {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const data = normalizeResume(body?.data, { keepEmptyLines: false });
  const title = (data.title || data.basics.name || 'My CV').slice(0, 120);
  try {
    if (typeof body?.id === 'string' && body.id) {
      const existing = await prisma.cvDocument.findFirst({ where: { id: body.id, userId: ent.userId! }, select: { id: true } });
      if (existing) {
        const doc = await prisma.cvDocument.update({
          where: { id: existing.id },
          data: { title, template: data.settings.template, data: data as any },
          select: { id: true, title: true, updated_at: true },
        });
        return NextResponse.json({ document: doc });
      }
    }
    const count = await prisma.cvDocument.count({ where: { userId: ent.userId! } });
    const limit = planFor(ent.isPro).savedCvs;
    if (count >= limit) {
      return NextResponse.json(
        {
          error: ent.isPro
            ? `You have reached the limit of ${limit} saved CVs. Delete one to save another.`
            : 'Free accounts can save 1 CV to their account. Upgrade to Pro to save unlimited CV versions (one per job you apply for).',
          upgrade: !ent.isPro,
        },
        { status: ent.isPro ? 400 : 402 },
      );
    }
    const doc = await prisma.cvDocument.create({
      data: { userId: ent.userId!, title, template: data.settings.template, data: data as any },
      select: { id: true, title: true, updated_at: true },
    });
    return NextResponse.json({ document: doc });
  } catch (err) {
    return dbError(err);
  }
}
