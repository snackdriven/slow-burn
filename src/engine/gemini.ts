import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

export async function* streamGemini(
  context: string,
  tone: Tone,
  apiKey: string,
  signal?: AbortSignal,
): AsyncIterable<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: buildSystemPrompt(tone),
  });

  const result = await model.generateContentStream(
    {
      contents: [{ role: 'user', parts: [{ text: context }] }],
    },
    signal ? { signal } : undefined,
  );

  let yielded = false;
  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) {
      yielded = true;
      yield text;
    }
  }

  if (!yielded) {
    throw new Error('Gemini returned no text (empty stream). Check your API key and model access.');
  }
}
