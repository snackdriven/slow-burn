export type Author = 'human' | 'claude' | 'gemini';
export type Mode = 'alternating' | 'auto' | 'custom';
export type Tone = 'dark' | 'absurd' | 'clinical' | 'lyrical' | 'none';
/** 'demo' routes all AI turns through the free Pollinations proxy. 'direct'
 *  uses the real Claude/Gemini APIs with user-supplied keys. */
export type Provider = 'demo' | 'direct';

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
