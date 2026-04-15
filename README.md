# Exquisite Corpse Machine

A generative storytelling / ideation tool inspired by the surrealist parlor game. Seed it with a fragment. The AI continues it. Then you continue from the AI's version without seeing your original. Loop. Watch what it becomes.

**Not a writing assistant. A mutation engine.**

## The point

Most AI writing tools optimize for coherence — they try to maintain your voice, your intent, your direction. This one does the opposite.

**Drift is a feature, not a bug.**

The further from your original seed the output gets, the more interesting the session. If someone proposes a change that makes the AI "remember the full context" or "stay on topic," push back — that collapses the whole thing to a generic chatbot.

The fold — showing each contributor only the last N lines of the previous segment — is the entire point. It is enforced at the engine boundary (`src/engine/claude.ts`, `src/engine/gemini.ts`) so it cannot leak by construction.

## Run

```bash
npm install
npm run dev
```

Bring your own keys:
- Anthropic API key (required) — https://console.anthropic.com
- Gemini API key (optional, needed for auto mode) — https://aistudio.google.com/apikey

Keys live in `localStorage` only.

## Features

- **Seed + fold** — configurable 1–5 line fold depth
- **Modes** — alternating (you/Claude), auto (Claude ↔ Gemini), custom
- **Tones** — none / dark / absurd / clinical / lyrical
- **Drift meter** — Jaccard-similarity signal bar; green→amber→red as the tape strays from the seed
- **Mutation timeline** — sparkline of per-turn drift, click a spike to jump to that segment
- **Exports** — copy plaintext, download JSON, styled tape HTML, annotated mutation report HTML
- **Share links** — gzip + base64url encoded session in URL fragment (≤30KB)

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

The engine is pure and tested. The UI is pure presentational. `App.tsx` is the only glue.

## Deployment

Static build to any host:

```bash
npm run build
# upload dist/ to tools.snackdriven.com/corpse (or wherever)
```

No backend. No server state.
