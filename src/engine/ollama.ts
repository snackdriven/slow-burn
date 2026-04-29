import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

const OLLAMA_BASE_URL = 'http://localhost:11434/v1';

export async function* streamOllama(
  context: string,
  tone: Tone,
  model: string,
  signal?: AbortSignal,
): AsyncIterable<string> {
  const response = await fetch(`${OLLAMA_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: buildSystemPrompt(tone) },
        { role: 'user', content: context },
      ],
      stream: true,
    }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `${response.status} Ollama: ${text || response.statusText}. Is Ollama running?`,
    );
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let yielded = false;
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') break;
        try {
          const parsed = JSON.parse(data) as {
            choices?: { delta?: { content?: string } }[];
          };
          const text = parsed.choices?.[0]?.delta?.content;
          if (text) {
            yielded = true;
            yield text;
          }
        } catch {
          // skip malformed chunk
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!yielded) {
    throw new Error('Ollama returned no text. Is the model loaded?');
  }
}
