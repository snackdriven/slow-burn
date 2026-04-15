# Exquisite Corpse Machine

A drift-focused writing toy. You drop in a sentence. The AI picks up from it. You pick up from the AI's version, but you only see the last few lines — not your own original. Loop. See what the thing becomes.

It's not a writing assistant. It's a mutation engine.

## The point

Most AI writing tools try to hold onto your voice, your intent, your through-line. This one does the opposite.

Drift is a feature, not a bug.

The further the tape gets from your original seed, the more interesting the session. If someone proposes a change that makes the AI "remember the full context" or "stay on topic," push back. That turns the whole thing back into a regular chatbot.

The fold (each contributor sees only the last N lines of the previous segment) is the whole idea. It's enforced at the engine boundary in `src/engine/claude.ts` and `src/engine/gemini.ts`, so it can't leak by construction.

## Run

```bash
npm install
npm run dev
```

Bring your own keys:
- Anthropic API key, required. https://console.anthropic.com
- Gemini API key, only needed for auto mode. https://aistudio.google.com/apikey

Keys live in `localStorage` and nowhere else.

## Features

- Seed + configurable fold depth, 1 to 5 lines
- Three modes: alternating (you/Claude), auto (Claude ↔ Gemini), custom
- Five tones: none, dark, absurd, clinical, lyrical
- Drift meter using Jaccard similarity. Green, amber, red as the tape strays from the seed
- Mutation timeline. Sparkline of per-turn drift, click a spike to jump to that segment
- Exports: plaintext copy, JSON download, styled tape HTML, annotated mutation report HTML
- Share links: gzip + base64url encoded session in the URL fragment, cap 30KB

## Test

```bash
npm run test          # vitest watch
npm run test:run      # vitest single run (130+ tests)
npm run test:e2e      # playwright smoke (needs `npx playwright install chromium` once)
```

## Structure

```
src/
├── engine/        pure — fold, rotation, prompts, drift, claude/gemini streamers
├── state/         types + useSession reducer + localStorage
├── ui/            presentational components only
├── lib/           export, share-link codec
└── App.tsx        turn-loop glue
```

Engine is pure and tested. UI is presentational only. `App.tsx` is the one place everything glues together. If you find yourself putting logic anywhere else, stop.

## Deployment

Static build, drop anywhere:

```bash
npm run build
# upload dist/ to your host (mine is tools.snackdriven.com/ecm)
```

No backend. No server state. Nothing to run.
