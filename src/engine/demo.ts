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
const POLLINATIONS_TOKEN_STORAGE = 'ecm:pollinationsToken';

export async function* streamDemo(
  context: string,
  tone: Tone,
  _apiKey: string,
  signal?: AbortSignal,
): AsyncIterable<string> {
  // Read an optional publishable Pollinations token from localStorage. With a
  // token we get the Seed tier (more models, higher rate limits). Without it,
  // we're on anonymous tier which only exposes `openai-fast` (GPT-OSS-20B).
  const token = (() => {
    try {
      return localStorage.getItem(POLLINATIONS_TOKEN_STORAGE) ?? '';
    } catch {
      return '';
    }
  })();

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // With a token, request a stronger chat-tuned model. Without it, stay on
  // the one model anonymous tier is allowed to hit.
  const model = token ? 'openai' : 'openai-fast';

  // The `anti-echo` hint is appended to the system prompt for this model
  // family specifically — gpt-oss-20b tends to restate the user's last line
  // before continuing. Better models ignore the hint without harm.
  const antiEcho =
    ' Do NOT restate, repeat, or quote any of the text I give you. Begin your contribution as if writing the very next paragraph.';

  const res = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: buildSystemPrompt(tone) + antiEcho },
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

  // Echo-strip guard: small models (gpt-oss-20b) sometimes restate the
  // user's context before continuing. We accumulate the first chunk of
  // output and compare to context. If the output starts with context
  // verbatim (modulo whitespace), we skip that many characters when
  // yielding. After ECHO_CHECK_CHARS we stop checking.
  const ECHO_CHECK_CHARS = 400;
  const normalizedContext = context.replace(/\s+/g, ' ').trim();
  let echoBuffer = '';
  let echoResolved = false;
  let skipLen = 0;

  const yieldWithEchoStrip = function* (delta: string): Generator<string> {
    if (echoResolved) {
      yield delta;
      return;
    }
    echoBuffer += delta;
    // Not enough yet to decide; hold.
    if (echoBuffer.length < Math.min(normalizedContext.length, ECHO_CHECK_CHARS)) {
      return;
    }
    echoResolved = true;
    const normalizedBuffer = echoBuffer.replace(/\s+/g, ' ').trim();
    if (normalizedBuffer.startsWith(normalizedContext)) {
      // Find the character offset in echoBuffer that corresponds to the end
      // of the echoed context. Walk through echoBuffer skipping whitespace
      // collapses until we've matched normalizedContext chars.
      let matched = 0;
      let inWs = false;
      for (let i = 0; i < echoBuffer.length; i++) {
        if (matched >= normalizedContext.length) {
          skipLen = i;
          break;
        }
        const ch = echoBuffer[i];
        if (/\s/.test(ch)) {
          if (!inWs) {
            inWs = true;
            matched++; // the collapsed single space
          }
        } else {
          inWs = false;
          matched++;
        }
      }
      if (skipLen === 0) skipLen = echoBuffer.length;
      const remaining = echoBuffer.slice(skipLen).replace(/^\s+/, '');
      if (remaining) yield remaining;
    } else {
      // No echo — flush the whole buffer.
      yield echoBuffer;
    }
  };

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
          for (const out of yieldWithEchoStrip(delta)) {
            yield out;
          }
        }
      } catch {
        // ignore parse errors — Pollinations sometimes emits non-JSON keepalives
      }
    }
  }

  // Flush any held echo buffer at stream end (in case total output was
  // shorter than our check threshold).
  if (!echoResolved && echoBuffer) {
    const normalizedBuffer = echoBuffer.replace(/\s+/g, ' ').trim();
    if (!normalizedBuffer.startsWith(normalizedContext)) {
      yield echoBuffer;
    }
  }

  if (!yielded) {
    throw new Error(
      'Demo mode returned no text. The free endpoint may be down — try real Claude or Gemini.',
    );
  }
}
