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

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const jobs = await prisma.jobApplication.findMany({
      where: { userId: session.user.id },
      orderBy: { created_at: 'desc' },
    });

    return NextResponse.json(jobs.map(serializeJob));
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { company, job_title, job_url, job_description, status } = body;

    if (!company || !job_title) {
      return NextResponse.json({ error: 'company and job_title are required.' }, { status: 400 });
    }

    const job = await prisma.jobApplication.create({
      data: {
        userId: session.user.id!,
        company,
        job_title,
        job_url: job_url || null,
        job_description: job_description || null,
        status: status || 'saved',
      },
    });

    return NextResponse.json(serializeJob(job), { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
