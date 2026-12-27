import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    const { resume, jobDescription } = await req.json();

    if (!resume || !jobDescription) {
      return NextResponse.json({ error: 'Resume and job description are required' }, { status: 400 });
    }

    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Nvidia API key not configured' }, { status: 500 });
    }

    const systemPrompt = `You are a professional resume editor. Given this resume and job description, rewrite the resume to better match the job. Rules:
1. Keep the candidate's voice and actual achievements — do not invent anything
2. Surgically add missing keywords where they fit naturally (do not stuff the skills section)
3. Strengthen weak bullet points using the STAR method
4. Do not change factual information (dates, company names, titles)
5. Return the optimized resume text only, formatted cleanly`;

    const userPrompt = `Job Description:\n${jobDescription}\n\nOriginal Resume:\n${resume}`;

    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'meta/llama-3.1-70b-instruct',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: true,
        temperature: 0.5
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Nvidia Error:', errorText);
      return NextResponse.json({ error: 'Failed to communicate with Nvidia API' }, { status: 500 });
    }

    // Return the readable stream directly to the client
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });

  } catch (error: any) {
    console.error('Optimize Resume API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
