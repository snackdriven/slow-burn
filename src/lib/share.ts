import type { Session } from '../state/types';

export const MAX_FRAGMENT_BYTES = 30_000;

function bytesToStream(bytes: Uint8Array): ReadableStream {
  // ReadableStream from bytes — works in both browsers and jsdom/Node 18+.
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

async function gzipCompress(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = bytesToStream(bytes).pipeThrough(
    new CompressionStream('gzip') as unknown as ReadableWritablePair,
  );
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function gzipDecompress(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = bytesToStream(bytes).pipeThrough(
    new DecompressionStream('gzip') as unknown as ReadableWritablePair,
  );
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  // Chunk to avoid call stack issues on large arrays.
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  // Validate base64url alphabet before decoding.
  if (!/^[A-Za-z0-9_-]*$/.test(s)) {
    throw new Error('Invalid base64url input');
  }
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function isValidSessionShape(v: unknown): v is Session {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return Array.isArray(o.segments) && typeof o.seed === 'string';
}

export async function encodeSessionToFragment(session: Session): Promise<string> {
  const json = JSON.stringify(session);
  const bytes = new TextEncoder().encode(json);
  const compressed = await gzipCompress(bytes);
  const fragment = toBase64Url(compressed);
  if (fragment.length > MAX_FRAGMENT_BYTES) {
    throw new Error('Session too large for URL; export JSON instead');
  }
  return fragment;
}

export async function decodeFragmentToSession(
  fragment: string,
): Promise<Session | null> {
  try {
    const compressed = fromBase64Url(fragment);
    const bytes = await gzipDecompress(compressed);
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!isValidSessionShape(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
