import { NextRequest, NextResponse } from 'next/server';
import { decode } from 'next-auth/jwt';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid Authorization header.' }, { status: 401 });
    }

    const token = authHeader.substring(7);

    // Auth.js v5 salts session JWTs with the cookie name.
    const secret = (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)!;
    let decoded: { id?: unknown } | null = null;
    for (const salt of ['__Secure-authjs.session-token', 'authjs.session-token']) {
      try {
        decoded = (await decode({ token, secret, salt })) as { id?: unknown } | null;
        if (decoded) break;
      } catch {
        // try the next salt
      }
    }

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Unauthorized: Invalid token.' }, { status: 401 });
    }

    const userId = decoded.id as string;

    const body = await request.json();
    const { company, jobTitle, jobUrl, jobDescription } = body;

    if (!company || !jobTitle) {
      return NextResponse.json(
        { error: 'Missing required parameters: company and jobTitle' },
        { status: 400 }
      );
    }

    const jobApplication = await prisma.jobApplication.create({
      data: {
        userId,
        company,
        job_title: jobTitle,
        job_url: jobUrl || null,
        job_description: jobDescription || null,
        status: 'saved',
      },
    });

    return NextResponse.json({
      success: true,
      jobApplication: {
        id: jobApplication.id,
        company: jobApplication.company,
        job_title: jobApplication.job_title,
        status: jobApplication.status,
      },
      message: `Job application at ${company} logged successfully!`,
    });
  } catch (error: unknown) {
    console.error('Extension save job API error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'An unexpected error occurred while saving the job application.' },
      { status: 500 }
    );
  }
}
