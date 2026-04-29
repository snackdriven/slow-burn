export type Author = 'human' | 'claude' | 'gemini' | 'ollama';
export type Mode = 'alternating' | 'auto' | 'custom';
export type Tone = 'dark' | 'absurd' | 'clinical' | 'lyrical' | 'none';
/** 'direct' uses Claude/Gemini APIs with user-supplied keys. 'local' routes
 *  all AI turns through a local Ollama instance at localhost:11434. */
export type Provider = 'direct' | 'local';

export interface Segment {
  id: string;
  author: Author;
  text: string;
  createdAt: number;
}

export interface Session {
  seed: string;
  foldDepth: 1 | 2 | 3 | 4 | 5;
  mode: Mode;
  rotation: Author[];
  toneHint: Tone;
  provider: Provider;
  segments: Segment[];
}
