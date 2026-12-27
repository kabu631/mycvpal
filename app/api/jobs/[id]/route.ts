import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

function serializeJob(j: { id: string; company: string; job_title: string; job_url: string | null; job_description: string | null; status: string; match_score: number | null; notes: string | null; interview_date: Date | null; meeting_link: string | null; contact_name: string | null; contact_email: string | null; created_at: Date }) {
  return {
    id: j.id,
    company: j.company,
    job_title: j.job_title,
    job_url: j.job_url,
    job_description: j.job_description,
    status: j.status,
    match_score: j.match_score,
    notes: j.notes,
    interview_date: j.interview_date?.toISOString() ?? null,
    meeting_link: j.meeting_link,
    contact_name: j.contact_name,
    contact_email: j.contact_email,
    created_at: j.created_at.toISOString(),
  };
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const updates = await request.json();

    // Prevent userId/id tampering
    delete updates.userId;
    delete updates.id;

    const result = await prisma.jobApplication.updateMany({
      where: { id: params.id, userId: session.user.id },
      data: updates,
    });

    if (result.count === 0) return NextResponse.json({ error: 'Job application not found.' }, { status: 404 });

    const job = await prisma.jobApplication.findUnique({ where: { id: params.id } });

    return NextResponse.json(serializeJob(job!));
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await prisma.jobApplication.deleteMany({
      where: { id: params.id, userId: session.user.id },
    });

    if (result.count === 0) return NextResponse.json({ error: 'Job application not found.' }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
