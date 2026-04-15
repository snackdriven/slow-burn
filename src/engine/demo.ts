import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

/**
 * Demo-mode streamer. Hits Pollinations.ai, a free public proxy that
 * serves OpenAI-compatible inference for a few small models. No API key
 * required. Quality varies; don't use for anything serious.
 *
 * Signature matches streamClaude / streamGemini so App.tsx can swap.
 * The apiKey param is ignored.
 */
export async function* streamDemo(
  context: string,
  tone: Tone,
  _apiKey: string,
  signal?: AbortSignal,
): AsyncIterable<string> {
  const res = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai-fast',
      messages: [
        { role: 'system', content: buildSystemPrompt(tone) },
        { role: 'user', content: context },
      ],
      stream: true,
      max_tokens: 1024,
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`${res.status} — demo endpoint failed`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let yielded = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      try {
        const parsed = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          yielded = true;
          yield delta;
        }
      } catch {
        // ignore parse errors — Pollinations sometimes emits non-JSON keepalives
      }
    }
  }

  if (!yielded) {
    throw new Error(
      'Demo mode returned no text. The free endpoint may be down — try real Claude or Gemini.',
    );
  }
}
