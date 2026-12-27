/**
 * Shared AI client for CV features. Works with any OpenAI-compatible API.
 *
 * Configuration (first match wins):
 *   AI_API_KEY + AI_BASE_URL (+ AI_MODEL)   — any OpenAI-compatible provider
 *   OPENROUTER_API_KEY (+ AI_MODEL)          — https://openrouter.ai
 *   NVIDIA_API_KEY (+ AI_MODEL)              — https://integrate.api.nvidia.com
 *
 * Tip: CV writing quality depends heavily on the model. Set AI_MODEL to the
 * strongest instruction-following model your provider offers.
 */
import OpenAI from 'openai';

interface Provider {
  client: OpenAI;
  model: string;
  name: string;
}

let cached: Provider | null | undefined;

function provider(): Provider | null {
  if (cached !== undefined) return cached;
  const timeout = 55_000;
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    cached = {
      client: new OpenAI({ apiKey: process.env.AI_API_KEY, baseURL: process.env.AI_BASE_URL, timeout, maxRetries: 1 }),
      model: process.env.AI_MODEL || 'gpt-4o-mini',
      name: 'custom',
    };
  } else if (process.env.OPENROUTER_API_KEY) {
    cached = {
      client: new OpenAI({
        apiKey: process.env.OPENROUTER_API_KEY,
        baseURL: 'https://openrouter.ai/api/v1',
        timeout,
        maxRetries: 1,
        defaultHeaders: { 'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://mycvfriend.com', 'X-Title': 'myCVpal' },
      }),
      model: process.env.AI_MODEL || 'meta-llama/llama-3.1-70b-instruct',
      name: 'openrouter',
    };
  } else if (process.env.NVIDIA_API_KEY) {
    cached = {
      client: new OpenAI({ apiKey: process.env.NVIDIA_API_KEY, baseURL: 'https://integrate.api.nvidia.com/v1', timeout, maxRetries: 1 }),
      model: process.env.AI_MODEL || 'meta/llama-3.1-70b-instruct',
      name: 'nvidia',
    };
  } else {
    cached = null;
  }
  return cached;
}

export function aiConfigured(): boolean {
  return provider() !== null;
}

export class AiError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

/** Pull a JSON object out of a model reply (handles code fences, prose, trailing commas). */
export function extractJson(text: string): unknown {
  let t = text.trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object in reply');
  const body = t.slice(start, end + 1);
  try {
    return JSON.parse(body);
  } catch {
    // Common model mistakes: trailing commas, smart quotes around keys.
    const repaired = body.replace(/,\s*([}\]])/g, '$1').replace(/[“”]/g, '"');
    return JSON.parse(repaired);
  }
}

function friendlyError(err: any): AiError {
  const status = err?.status || err?.statusCode || err?.response?.status;
  const msg = String(err?.message || '');
  if (status === 401 || /invalid api key|unauthorized/i.test(msg)) return new AiError('The AI service rejected the API key. Please check the AI key in your server settings.', 502);
  if (status === 402 || /insufficient|balance|credits/i.test(msg)) return new AiError('The AI service account has run out of credit. Please top it up and try again.', 502);
  if (status === 429) return new AiError('The AI service is busy right now. Please wait a few seconds and try again.', 429);
  if (/timeout|timed out|aborted/i.test(msg)) return new AiError('The AI took too long to respond. Please try again — shorter input is faster.', 504);
  return new AiError('The AI writer is temporarily unavailable. Please try again in a moment.', 502);
}

/**
 * Ask the model for a JSON object. Retries once (without JSON mode, then with a
 * "fix your JSON" nudge) before giving up.
 */
export async function chatJSON(opts: { system: string; user: string; maxTokens?: number; temperature?: number }): Promise<unknown> {
  const p = provider();
  if (!p) throw new AiError('AI is not configured on this server. Add OPENROUTER_API_KEY or NVIDIA_API_KEY to the environment.', 503);

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: opts.system },
    { role: 'user', content: opts.user },
  ];

  const call = async (jsonMode: boolean, msgs = messages) => {
    const res = await p.client.chat.completions.create({
      model: p.model,
      messages: msgs,
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 3000,
      ...(jsonMode ? { response_format: { type: 'json_object' as const } } : {}),
    });
    return res.choices[0]?.message?.content ?? '';
  };

  let content = '';
  try {
    content = await call(true);
  } catch (err: any) {
    // Some models/providers reject response_format — retry without it.
    if ((err?.status === 400 || err?.status === 422) && /response_format|json/i.test(String(err?.message))) {
      try {
        content = await call(false);
      } catch (e2) {
        throw friendlyError(e2);
      }
    } else {
      throw friendlyError(err);
    }
  }

  try {
    return extractJson(content);
  } catch {
    try {
      const retry = await call(false, [
        ...messages,
        { role: 'assistant', content: content.slice(0, 6000) },
        { role: 'user', content: 'That was not valid JSON. Reply again with ONLY the corrected JSON object — no prose, no code fences.' },
      ]);
      return extractJson(retry);
    } catch (err) {
      if (err instanceof AiError) throw err;
      throw new AiError('The AI returned an unreadable answer. Please try again.', 502);
    }
  }
}
