import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { effectivePlan, isAdminUser } from '@/lib/entitlements';


export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userDoc = await prisma.user.findUnique({ where: { id: session.user.id } });

    const isAdmin = isAdminUser(userDoc);

    const plan = userDoc ? await effectivePlan(userDoc) : 'free';

    if (!isAdmin && plan !== 'pro' && plan !== 'team') {
      return NextResponse.json(
        { error: 'AI Cover Letter generation is a Pro feature. Please upgrade to Pro to unlock.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { resumeText, jobDescription, company, jobTitle, keyPoints, tone } = body;

    if (!resumeText || !jobDescription || !company || !jobTitle) {
      return NextResponse.json(
        { error: 'Missing required fields: resumeText, jobDescription, company, jobTitle' },
        { status: 400 }
      );
    }

    const requestedTone = tone || 'Professional';

    const systemPrompt = `You are an expert executive cover letter writer and professional recruiter.
Write a highly compelling, tailored, and ${requestedTone.toLowerCase()} cover letter that perfectly aligns the candidate's resume with the job description.
The letter must:
1. Be structured professionally (Date, Recruiter/Hiring Manager Address placeholder, Subject Line, Salutation, 3-4 impactful body paragraphs, and formal Sign-off).
2. Directly reference the company "${company}" and target job title "${jobTitle}".
3. Target a length of 250-350 words.
4. Quantify achievements where possible based on the resume details, demonstrating maximum value add.
5. Avoid generic buzzwords and filler phrases. Keep the tone ${requestedTone.toLowerCase()} and polished.
6. Use markdown for styling (like bolding key metrics, italicizing company name where relevant) but DO NOT output other wrappers or conversational preambles.
Start directly with the cover letter text.`;

    const userPrompt = `### RESUME TEXT:
${resumeText}

### JOB DESCRIPTION:
${jobDescription}

### TARGET POSITION:
Job Title: ${jobTitle}
Company: ${company}

${keyPoints ? `### KEY POINTS TO EMPHASIZE:\n${keyPoints}` : ''}`;

    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.NVIDIA_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'meta/llama-3.1-70b-instruct',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: true,
        temperature: 0.6,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate from Nvidia API');
    }

    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: unknown) {
    console.error('Cover letter generation error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'An unexpected error occurred during cover letter generation.' },
      { status: 500 }
    );
  }
}
