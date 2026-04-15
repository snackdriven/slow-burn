import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildSystemPrompt } from './prompts';

const generateContentStreamMock = vi.fn();
const getGenerativeModelMock = vi.fn();
const constructorSpy = vi.fn();

vi.mock('@google/generative-ai', () => {
  class MockGoogleGenerativeAI {
    constructor(apiKey: string) {
      constructorSpy(apiKey);
    }
    getGenerativeModel(opts: unknown) {
      getGenerativeModelMock(opts);
      return { generateContentStream: generateContentStreamMock };
    }
  }
  return { GoogleGenerativeAI: MockGoogleGenerativeAI };
});

// Import after mock registration.
import { streamGemini } from './gemini';

function makeStream(chunks: Array<{ text: () => string }>) {
  return {
    stream: {
      async *[Symbol.asyncIterator]() {
        for (const c of chunks) yield c;
      },
    },
  };
}

describe('streamGemini', () => {
  beforeEach(() => {
    generateContentStreamMock.mockReset();
    getGenerativeModelMock.mockReset();
    constructorSpy.mockReset();
  });

  it('passes buildSystemPrompt(tone) as systemInstruction and context verbatim as user content, yields text chunks in order', async () => {
    const chunks = [
      { text: () => 'Hello' },
      { text: () => ' world' },
      { text: () => '.' },
    ];
    generateContentStreamMock.mockResolvedValue(makeStream(chunks));

    const context = 'line one\nline two\nline three';
    const tone = 'dark' as const;
    const apiKey = 'gemini-test-123';

    const out: string[] = [];
    for await (const delta of streamGemini(context, tone, apiKey)) {
      out.push(delta);
    }

    expect(out).toEqual(['Hello', ' world', '.']);

    // Verify client instantiation with apiKey.
    expect(constructorSpy).toHaveBeenCalledTimes(1);
    expect(constructorSpy).toHaveBeenCalledWith(apiKey);

    // Verify model selection with systemInstruction.
    expect(getGenerativeModelMock).toHaveBeenCalledTimes(1);
    const modelOpts = getGenerativeModelMock.mock.calls[0][0];
    expect(modelOpts.model).toBe('gemini-2.0-flash');
    expect(modelOpts.systemInstruction).toBe(buildSystemPrompt('dark'));

    // Verify user content is context verbatim (no history).
    expect(generateContentStreamMock).toHaveBeenCalledTimes(1);
    const streamArg = generateContentStreamMock.mock.calls[0][0];
    // Accept either a plain string or a structured contents array.
    if (typeof streamArg === 'string') {
      expect(streamArg).toBe(context);
    } else {
      expect(streamArg).toEqual({
        contents: [{ role: 'user', parts: [{ text: context }] }],
      });
    }
  });

  it('yields deltas in order across multiple chunks', async () => {
    const chunks = [
      { text: () => 'a' },
      { text: () => 'b' },
      { text: () => 'c' },
      { text: () => 'd' },
    ];
    generateContentStreamMock.mockResolvedValue(makeStream(chunks));

    const out: string[] = [];
    for await (const delta of streamGemini('ctx', 'none', 'k')) {
      out.push(delta);
    }
    expect(out).toEqual(['a', 'b', 'c', 'd']);
  });

  it('filters empty-text chunks but still yields real ones', async () => {
    const chunks = [
      { text: () => '' },
      { text: () => 'real text' },
      { text: () => '' },
    ];
    generateContentStreamMock.mockResolvedValue(makeStream(chunks));

    const out: string[] = [];
    for await (const delta of streamGemini('ctx', 'none', 'k')) {
      out.push(delta);
    }
    expect(out).toEqual(['real text']);
  });

  it('throws when all chunks are empty (zero text yielded)', async () => {
    const chunks = [{ text: () => '' }, { text: () => '' }];
    generateContentStreamMock.mockResolvedValue(makeStream(chunks));

    await expect(async () => {
      for await (const _ of streamGemini('ctx', 'none', 'k')) {
        void _;
      }
    }).rejects.toThrow(/no text/i);
  });

  it('propagates errors from the SDK', async () => {
    generateContentStreamMock.mockRejectedValue(new Error('API error'));

    await expect(async () => {
      for await (const _ of streamGemini('ctx', 'none', 'k')) {
        // no-op
      }
    }).rejects.toThrow('API error');
  });
});
