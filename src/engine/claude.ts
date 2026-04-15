import type { Tone } from '../state/types';

export async function* streamClaude(
  context: string,
  tone: Tone,
  apiKey: string
): AsyncIterable<string> {
  void context;
  void tone;
  void apiKey;
  throw new Error('not implemented');
  yield '';
}
