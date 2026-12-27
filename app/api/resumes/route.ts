import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const resumes = await prisma.resume.findMany({
      where: { userId: session.user.id },
      orderBy: { created_at: 'desc' },
    });

    const data = resumes.map((r) => ({
      id: r.id,
      title: r.title,
      content_text: r.content_text,
      created_at: r.created_at.toISOString(),
    }));

    return NextResponse.json(data);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, content_text } = await request.json();
    if (!title || content_text === undefined) {
      return NextResponse.json({ error: 'title and content_text are required.' }, { status: 400 });
    }

    const resume = await prisma.resume.create({
      data: { userId: session.user.id!, title, content_text },
    });

    return NextResponse.json(
      { id: resume.id, title: resume.title, content_text: resume.content_text, created_at: resume.created_at.toISOString() },
      { status: 201 }
    );
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
