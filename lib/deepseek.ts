import OpenAI from 'openai';

// Instantiate the OpenAI SDK configured to route requests to the Nvidia API
const openai = new OpenAI({
  // Placeholder keeps the build working when the key is not set; requests then fail with a clear 401.
  apiKey: process.env.NVIDIA_API_KEY || 'not-configured',
  baseURL: 'https://integrate.api.nvidia.com/v1',
});

export interface ScanResultPayload {
  match_score: number;
  missing_keywords: string[];
  formatting_issues: string[];
  suggestions: string[];
}

/**
 * Uses the Nvidia chat completion API to analyze a resume against a job description.
 * Instructs the LLM to return structured feedback in JSON format.
 */
export async function scanResume(
  resumeText: string,
  jobDescription: string
): Promise<ScanResultPayload> {
  const systemPrompt = `You are an expert Applicant Tracking System (ATS) parser and hiring consultant.
Analyze the user's resume against the provided job description.
Your analysis must be returned STRICTLY as a JSON object with the following schema:
{
  "match_score": number (integer between 0 and 100 representing how well the resume matches the job description),
  "missing_keywords": string[] (list of important keywords, tools, skills, or certifications present in the job description but missing or weak in the resume),
  "formatting_issues": string[] (list of potential ATS parsing issues in the resume formatting, e.g. multi-column layouts, tables, header/footer text, missing contact info),
  "suggestions": string[] (actionable suggestions to improve the resume match score and overall quality)
}

Do not include any markup, markdown wrappers (like \`\`\`json), or conversational filler text in your response. Return ONLY the raw valid JSON string.`;

  const userPrompt = `### RESUME TEXT:
${resumeText}

### JOB DESCRIPTION:
${jobDescription}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'meta/llama-3.1-70b-instruct',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      // Nvidia supports response_format JSON mode for Llama 3
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Received empty response from Nvidia API.');
    }

    const result: ScanResultPayload = JSON.parse(content);
    
    // Fallback/validation constraints
    return {
      match_score: typeof result.match_score === 'number' ? Math.max(0, Math.min(100, result.match_score)) : 0,
      missing_keywords: Array.isArray(result.missing_keywords) ? result.missing_keywords : [],
      formatting_issues: Array.isArray(result.formatting_issues) ? result.formatting_issues : [],
      suggestions: Array.isArray(result.suggestions) ? result.suggestions : [],
    };
  } catch (error: unknown) {
    console.error('Nvidia Scan Error:', error);
    throw new Error(`Nvidia resume scanning failed: ${(error as Error).message}`);
  }
}
