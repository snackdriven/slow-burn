import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildSystemPrompt } from './prompts';

// Capture constructor args and stream calls.
const streamMock = vi.fn();
const constructorSpy = vi.fn();

vi.mock('@anthropic-ai/sdk', () => {
  class MockAnthropic {
    public messages: { stream: typeof streamMock };
    constructor(opts: unknown) {
      constructorSpy(opts);
      this.messages = { stream: streamMock };
    }
  }
  return { default: MockAnthropic };
});

// Import after mock is registered.
import { streamClaude } from './claude';

function makeAsyncIterableEvents(events: unknown[]) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const e of events) yield e;
    },
  };
}

describe('streamClaude', () => {
  beforeEach(() => {
    streamMock.mockReset();
    constructorSpy.mockReset();
  });

  it('passes buildSystemPrompt(tone) as system and context verbatim as user message, yields text deltas in order', async () => {
    const events = [
      { type: 'message_start' },
      { type: 'content_block_start', index: 0 },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ' world' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: '.' } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_stop' },
    ];
    streamMock.mockReturnValue(makeAsyncIterableEvents(events));

    const context = 'line one\nline two\nline three';
    const tone = 'dark' as const;
    const apiKey = 'sk-test-123';

    const out: string[] = [];
    for await (const delta of streamClaude(context, tone, apiKey)) {
      out.push(delta);
    }

    expect(out).toEqual(['Hello', ' world', '.']);

    // Verify client instantiation.
    expect(constructorSpy).toHaveBeenCalledTimes(1);
    expect(constructorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ apiKey, dangerouslyAllowBrowser: true })
    );

    // Verify stream call.
    expect(streamMock).toHaveBeenCalledTimes(1);
    const call = streamMock.mock.calls[0][0];
    expect(call.system).toBe(buildSystemPrompt('dark'));
    expect(call.model).toBe('claude-sonnet-4-6');
    expect(call.max_tokens).toBe(1024);
    expect(call.messages).toEqual([
      { role: 'user', content: context },
    ]);
  });

  it('ignores non-text_delta events', async () => {
    const events = [
      { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{}' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'only this' } },
      { type: 'ping' },
    ];
    streamMock.mockReturnValue(makeAsyncIterableEvents(events));

    const out: string[] = [];
    for await (const delta of streamClaude('ctx', 'none', 'k')) {
      out.push(delta);
    }
    expect(out).toEqual(['only this']);
  });
});
