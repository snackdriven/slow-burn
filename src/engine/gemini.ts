import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Tone } from '../state/types';
import { buildSystemPrompt } from './prompts';

export async function* streamGemini(
  context: string,
  tone: Tone,
  apiKey: string
): AsyncIterable<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: buildSystemPrompt(tone),
  });

  const result = await model.generateContentStream({
    contents: [{ role: 'user', parts: [{ text: context }] }],
  });

  for await (const chunk of result.stream) {
    yield chunk.text();
  }
}
