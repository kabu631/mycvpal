import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { scanResume } from '@/lib/deepseek';
import { effectivePlan, isAdminUser } from '@/lib/entitlements';



export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const resumeId = searchParams.get('resumeId');
    const jobId = searchParams.get('jobId');

    if (!resumeId || !jobId) {
      return NextResponse.json({ error: 'Missing resumeId or jobId' }, { status: 400 });
    }

    const scan = await prisma.scanResult.findFirst({
      where: { resumeId, jobApplicationId: jobId, userId: session.user.id },
      orderBy: { created_at: 'desc' },
    });

    if (!scan) {
      return NextResponse.json({ scan: null });
    }

    return NextResponse.json({
      scan: {
        id: scan.id,
        resume_id: scan.resumeId,
        job_application_id: scan.jobApplicationId,
        match_score: scan.match_score,
        missing_keywords: scan.missing_keywords,
        formatting_issues: scan.formatting_issues,
        suggestions: scan.suggestions,
        created_at: scan.created_at,
      },
    });
  } catch (error: unknown) {
    console.error('Scan GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch scan result' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { resumeId, jobApplicationId } = body;

    if (!resumeId || !jobApplicationId) {
      return NextResponse.json(
        { error: 'Missing required parameters: resumeId and jobApplicationId' },
        { status: 400 }
      );
    }

    const userId = session.user.id!;

    const userDoc = await prisma.user.findUnique({ where: { id: userId } });
    if (!userDoc) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const plan = await effectivePlan(userDoc);
    const scansUsed = userDoc.scans_used || 0;
    const scansLimit = userDoc.scans_limit || 10;
    const isAdmin = isAdminUser(userDoc);

    if (!isAdmin && plan !== 'pro' && plan !== 'team' && scansUsed >= scansLimit) {
      return NextResponse.json(
        { error: 'Monthly scan credit limit reached. Please upgrade to Pro inside settings for unlimited scanning.' },
        { status: 403 }
      );
    }

    const resume = await prisma.resume.findFirst({ where: { id: resumeId, userId } });
    if (!resume) {
      return NextResponse.json({ error: 'Resume not found or access denied.' }, { status: 404 });
    }

    const jobApplication = await prisma.jobApplication.findFirst({ where: { id: jobApplicationId, userId } });
    if (!jobApplication) {
      return NextResponse.json({ error: 'Job application not found or access denied.' }, { status: 404 });
    }

    if (!jobApplication.job_description) {
      return NextResponse.json({ error: 'Job application lacks a job description to scan against.' }, { status: 400 });
    }

    const analysis = await scanResume(resume.content_text, jobApplication.job_description);

    const scanResult = await prisma.scanResult.create({
      data: {
        userId,
        resumeId,
        jobApplicationId,
        match_score: analysis.match_score,
        missing_keywords: analysis.missing_keywords,
        formatting_issues: analysis.formatting_issues,
        suggestions: analysis.suggestions,
      },
    });

    if (!isAdmin && plan !== 'pro' && plan !== 'team') {
      await prisma.user.update({
        where: { id: userId },
        data: { scans_used: { increment: 1 } },
      });
    }

    await prisma.jobApplication.update({
      where: { id: jobApplicationId },
      data: { match_score: analysis.match_score },
    });

    return NextResponse.json({
      success: true,
      scanResult: {
        id: scanResult.id,
        resume_id: resumeId,
        job_application_id: jobApplicationId,
        match_score: scanResult.match_score,
        missing_keywords: scanResult.missing_keywords,
        formatting_issues: scanResult.formatting_issues,
        suggestions: scanResult.suggestions,
        created_at: scanResult.created_at.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error('Resume scanning error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'An unexpected error occurred during resume scanning.' },
      { status: 500 }
    );
  }
}
