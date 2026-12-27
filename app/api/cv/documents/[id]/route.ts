import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getEntitlements } from '@/lib/entitlements';
import { normalizeResume } from '@/lib/cv/schema';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const doc = await prisma.cvDocument.findFirst({ where: { id: params.id, userId: ent.userId! } });
    if (!doc) return NextResponse.json({ error: 'CV not found.' }, { status: 404 });
    return NextResponse.json({ document: { id: doc.id, title: doc.title, updated_at: doc.updated_at, data: normalizeResume(doc.data) } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Could not load this CV.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const ent = await getEntitlements();
  if (!ent.signedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const res = await prisma.cvDocument.deleteMany({ where: { id: params.id, userId: ent.userId! } });
    if (!res.count) return NextResponse.json({ error: 'CV not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Could not delete this CV.' }, { status: 500 });
  }
}
