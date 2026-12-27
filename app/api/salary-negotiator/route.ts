import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { offerAmount, desiredSalary, yearsOfExperience, keyAchievements, tone } = body;

    if (!offerAmount || !desiredSalary) {
      return NextResponse.json(
        { error: 'Missing required fields: offerAmount, desiredSalary' },
        { status: 400 }
      );
    }

    const requestedTone = tone || 'Collaborative';

    const systemPrompt = `You are an expert career coach and negotiation strategist.
Write a professional salary negotiation counter-offer email to a recruiter or hiring manager.
The letter must:
1. Open with gratitude for the offer.
2. State the desired salary clearly with specific justification based on the provided parameters.
3. Reference the user's achievements as leverage.
4. End with a collaborative tone that keeps the relationship positive.
5. Keep the overall tone ${requestedTone.toLowerCase()}.
6. Use clear spacing and placeholders like [Hiring Manager Name] where necessary.
Return the email text only, without conversational preamble.`;

    const userPrompt = `### NEGOTIATION PARAMETERS:
Initial Offer Amount: ${offerAmount}
Target/Desired Salary: ${desiredSalary}
Years of Experience: ${yearsOfExperience || 'Not specified'}

### KEY ACHIEVEMENTS FOR LEVERAGE:
${keyAchievements || 'General industry experience and strong track record of results.'}`;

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
        temperature: 0.5,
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
    console.error('Salary negotiator generation error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
