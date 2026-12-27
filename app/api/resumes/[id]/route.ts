import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title } = await request.json();

    const result = await prisma.resume.updateMany({
      where: { id: params.id, userId: session.user.id },
      data: { title },
    });

    if (result.count === 0) return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });

    const resume = await prisma.resume.findUnique({ where: { id: params.id } });

    return NextResponse.json({
      id: resume!.id,
      title: resume!.title,
      content_text: resume!.content_text,
      created_at: resume!.created_at.toISOString(),
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await prisma.resume.deleteMany({
      where: { id: params.id, userId: session.user.id },
    });

    if (result.count === 0) return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
