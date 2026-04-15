import { describe, it, expect } from 'vitest';
import type { Session } from '../state/types';
import {
  encodeSessionToFragment,
  decodeFragmentToSession,
  MAX_FRAGMENT_BYTES,
} from './share';

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    seed: 'seed-abc-123',
    foldDepth: 3,
    mode: 'alternating',
    rotation: ['human', 'claude', 'gemini'],
    toneHint: 'dark',
    provider: 'direct',
    segments: [
      { id: 's1', author: 'human', text: 'The door opens.', createdAt: 1 },
      { id: 's2', author: 'claude', text: 'Behind it, a hallway.', createdAt: 2 },
      { id: 's3', author: 'gemini', text: 'The walls breathe.', createdAt: 3 },
    ],
    ...overrides,
  };
}

describe('share: encodeSessionToFragment / decodeFragmentToSession', () => {
  it('round-trips a sample session', async () => {
    const session = makeSession();
    const fragment = await encodeSessionToFragment(session);
    const decoded = await decodeFragmentToSession(fragment);
    expect(decoded).toEqual(session);
  });

  it('produces a URL-safe fragment (no +, /, =)', async () => {
    const session = makeSession();
    const fragment = await encodeSessionToFragment(session);
    expect(fragment).not.toMatch(/[+/=]/);
    // base64url alphabet only
    expect(fragment).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('returns null when decoding garbage', async () => {
    const result = await decodeFragmentToSession('this is not valid base64!!!');
    expect(result).toBeNull();
  });

  it('returns null when decoding a truncated fragment', async () => {
    const session = makeSession();
    const fragment = await encodeSessionToFragment(session);
    const truncated = fragment.slice(0, Math.floor(fragment.length / 2));
    const result = await decodeFragmentToSession(truncated);
    expect(result).toBeNull();
  });

  it('returns null when decoded JSON lacks segments array', async () => {
    // Encode a valid-looking but shape-invalid payload
    const badPayload = JSON.stringify({ seed: 'x', foldDepth: 1 });
    const bytes = new TextEncoder().encode(badPayload);
    const cs = new CompressionStream('gzip');
    const src = new ReadableStream({
      start(c) {
        c.enqueue(bytes);
        c.close();
      },
    });
    const compressed = new Uint8Array(
      await new Response(
        src.pipeThrough(cs as unknown as ReadableWritablePair),
      ).arrayBuffer(),
    );
    let bin = '';
    for (const b of compressed) bin += String.fromCharCode(b);
    const fragment = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const result = await decodeFragmentToSession(fragment);
    expect(result).toBeNull();
  });

  it('returns null when decoded JSON lacks seed string', async () => {
    const badPayload = JSON.stringify({ segments: [], foldDepth: 1 });
    const bytes = new TextEncoder().encode(badPayload);
    const cs = new CompressionStream('gzip');
    const src = new ReadableStream({
      start(c) {
        c.enqueue(bytes);
        c.close();
      },
    });
    const compressed = new Uint8Array(
      await new Response(
        src.pipeThrough(cs as unknown as ReadableWritablePair),
      ).arrayBuffer(),
    );
    let bin = '';
    for (const b of compressed) bin += String.fromCharCode(b);
    const fragment = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const result = await decodeFragmentToSession(fragment);
    expect(result).toBeNull();
  });

  it('throws when a very large session exceeds MAX_FRAGMENT_BYTES', async () => {
    // 100 segments of 500 chars each = ~50KB uncompressed.
    // Use high-entropy content so gzip can't collapse it below the limit.
    // Deterministic PRNG for reproducibility.
    let rngState = 0xdeadbeef;
    const rand = () => {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState;
    };
    const segments = Array.from({ length: 100 }, (_, i) => ({
      id: `seg-${i}`,
      author: 'human' as const,
      text: Array.from({ length: 500 }, () =>
        String.fromCharCode(33 + (rand() % 93)),
      ).join(''),
      createdAt: i,
    }));
    const session = makeSession({ segments });

    await expect(encodeSessionToFragment(session)).rejects.toThrow(
      /Session too large/i,
    );
  });

  it('MAX_FRAGMENT_BYTES is 30000', () => {
    expect(MAX_FRAGMENT_BYTES).toBe(30_000);
  });

  it('round-trips a minimal empty-segments session', async () => {
    const session = makeSession({ segments: [] });
    const fragment = await encodeSessionToFragment(session);
    const decoded = await decodeFragmentToSession(fragment);
    expect(decoded).toEqual(session);
  });
});
