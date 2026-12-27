import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import OpenAI from 'openai';
import { effectivePlan, isAdminUser } from '@/lib/entitlements';

const openai = new OpenAI({
  // Placeholder keeps the build working when the key is not set; requests then fail with a clear 401.
  apiKey: process.env.NVIDIA_API_KEY || 'not-configured',
  baseURL: 'https://integrate.api.nvidia.com/v1',
});



export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobApplicationId = searchParams.get('jobApplicationId');

    if (!jobApplicationId) {
      return NextResponse.json({ error: 'Missing jobApplicationId' }, { status: 400 });
    }

    const prep = await prisma.interviewPrep.findFirst({
      where: { jobApplicationId, userId: session.user.id },
      orderBy: { created_at: 'desc' },
    });

    if (!prep) {
      return NextResponse.json({ interviewPrep: null });
    }

    return NextResponse.json({
      interviewPrep: {
        id: prep.id,
        job_application_id: prep.jobApplicationId,
        behavioral: prep.behavioral,
        technical: prep.technical,
        company_research: prep.company_research,
        elevator_pitch: prep.elevator_pitch,
        created_at: prep.created_at,
      },
    });
  } catch (error: unknown) {
    console.error('Interview prep GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch interview prep' }, { status: 500 });
  }
}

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
        { error: 'Interview Prep is a Pro feature. Please upgrade to Pro to unlock.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { resumeText, jobDescription, company, jobTitle, jobApplicationId } = body;

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        { error: 'Missing required parameters: resumeText and jobDescription' },
        { status: 400 }
      );
    }

    const systemPrompt = `You are a senior career coach and interview strategist with 15+ years of experience preparing candidates for top-tier positions.

Based on the candidate's resume and the target job description, generate comprehensive interview preparation materials.

Return your response STRICTLY as a JSON object with this exact schema:
{
  "behavioral": [
    {
      "question": "The behavioral interview question",
      "talkingPoints": ["Suggested talking point 1 drawn from resume experience", "Talking point 2", "Talking point 3"]
    }
  ],
  "technical": [
    {
      "question": "The technical interview question",
      "talkingPoints": ["Key concept or framework to discuss", "Specific example from experience", "How to demonstrate depth"]
    }
  ],
  "company_research": [
    "Research prompt or area to investigate about the company"
  ],
  "elevator_pitch": "A compelling 30-second elevator pitch tailored to this specific role"
}

Rules:
1. Generate exactly 6 behavioral questions using the STAR method. Draw talking points directly from the candidate's resume experiences.
2. Generate exactly 6 technical questions specific to the role's tech stack and requirements. Include concrete talking points.
3. Generate exactly 4 company research prompts that help the candidate demonstrate genuine interest.
4. The elevator pitch must be concise (under 80 words), mention the candidate's strongest qualifications from the resume, and connect them to the role.
5. Questions should range from common to advanced difficulty.
6. Do not include any markdown, code fences, or conversational text. Return ONLY the raw JSON.`;

    const userPrompt = `### CANDIDATE RESUME:
${resumeText}

### TARGET POSITION: ${jobTitle} at ${company}

### JOB DESCRIPTION:
${jobDescription}`;

    const response = await openai.chat.completions.create({
      model: 'meta/llama-3.1-70b-instruct',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Received empty response from Nvidia API.');
    }

    const result = JSON.parse(content);

    const behavioral = Array.isArray(result.behavioral)
      ? result.behavioral.map((q: any) => ({
          question: String(q.question || ''),
          talkingPoints: Array.isArray(q.talkingPoints) ? q.talkingPoints.map(String) : [],
        }))
      : [];

    const technical = Array.isArray(result.technical)
      ? result.technical.map((q: any) => ({
          question: String(q.question || ''),
          talkingPoints: Array.isArray(q.talkingPoints) ? q.talkingPoints.map(String) : [],
        }))
      : [];

    const company_research = Array.isArray(result.company_research)
      ? result.company_research.map(String)
      : [];

    const elevator_pitch = typeof result.elevator_pitch === 'string' ? result.elevator_pitch : '';

    const record = await prisma.interviewPrep.create({
      data: {
        userId: session.user.id!,
        jobApplicationId: jobApplicationId || null,
        behavioral,
        technical,
        company_research,
        elevator_pitch,
      },
    });

    return NextResponse.json({
      success: true,
      interviewPrep: {
        id: record.id,
        behavioral,
        technical,
        company_research,
        elevator_pitch,
        created_at: record.created_at.toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error('Interview prep generation error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'An unexpected error occurred during interview prep generation.' },
      { status: 500 }
    );
  }
}
