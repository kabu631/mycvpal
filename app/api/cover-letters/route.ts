import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json({ error: 'Missing jobId' }, { status: 400 });
    }

    const letter = await prisma.coverLetter.findFirst({
      where: { userId: session.user.id, jobApplicationId: jobId },
      orderBy: { created_at: 'desc' },
    });

    if (!letter) {
      return NextResponse.json({ coverLetter: null });
    }

    return NextResponse.json({
      coverLetter: {
        id: letter.id,
        job_application_id: letter.jobApplicationId,
        content: letter.content,
      },
    });
  } catch (error: unknown) {
    console.error('Cover letter GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch cover letter' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { jobApplicationId, content } = await request.json();

    if (!jobApplicationId || !content) {
      return NextResponse.json({ error: 'Missing jobApplicationId or content' }, { status: 400 });
    }

    const letter = await prisma.coverLetter.create({
      data: { userId: session.user.id!, jobApplicationId, content },
    });

    return NextResponse.json({
      coverLetter: { id: letter.id, job_application_id: letter.jobApplicationId, content: letter.content },
    });
  } catch (error: unknown) {
    console.error('Cover letter POST error:', error);
    return NextResponse.json({ error: 'Failed to save cover letter' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, content } = await request.json();

    if (!id || !content) {
      return NextResponse.json({ error: 'Missing id or content' }, { status: 400 });
    }

    const result = await prisma.coverLetter.updateMany({
      where: { id, userId: session.user.id },
      data: { content },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Cover letter not found' }, { status: 404 });
    }

    const updated = await prisma.coverLetter.findUnique({ where: { id } });

    return NextResponse.json({
      coverLetter: {
        id: updated!.id,
        job_application_id: updated!.jobApplicationId,
        content: updated!.content,
      },
    });
  } catch (error: unknown) {
    console.error('Cover letter PUT error:', error);
    return NextResponse.json({ error: 'Failed to update cover letter' }, { status: 500 });
  }
}
