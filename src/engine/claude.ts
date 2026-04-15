import Anthropic from '@anthropic-ai/sdk';
import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

export async function* streamClaude(
  context: string,
  tone: Tone,
  apiKey: string,
  signal?: AbortSignal,
): AsyncIterable<string> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  // `messages.create({ stream: true })` returns a raw SSE iterator whose
  // underlying fetch throws on HTTP errors. `messages.stream()` wraps errors
  // in event handlers and can silently close on a 401, which hides the
  // failure from callers. We want errors to propagate.
  const stream = await client.messages.create(
    {
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: buildSystemPrompt(tone),
      messages: [{ role: 'user', content: context }],
      stream: true,
    },
    signal ? { signal } : undefined,
  );

  let yielded = false;
  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      yielded = true;
      yield event.delta.text;
    }
  }

  if (!yielded) {
    throw new Error('Claude returned no text (empty stream). Check your API key and model access.');
  }
}
