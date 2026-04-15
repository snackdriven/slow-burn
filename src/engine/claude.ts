import Anthropic from '@anthropic-ai/sdk';
import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

export async function* streamClaude(
  context: string,
  tone: Tone,
  apiKey: string
): AsyncIterable<string> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  const stream = client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: buildSystemPrompt(tone),
    messages: [{ role: 'user', content: context }],
  });

  for await (const event of stream as AsyncIterable<Anthropic.Messages.RawMessageStreamEvent>) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      yield event.delta.text;
    }
  }
}
