# Exquisite Corpse Machine — Implementation Plan (SPARC)

> **For Claude:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task.
> **Parallelization:** See "Parallel Tracks" section. Use `superpowers:dispatching-parallel-agents` to run independent tracks concurrently.

**Goal:** Build a single-file web artifact that implements the Exquisite Corpse Machine — a drift-focused generative text tool with a scrolling "tape" UI, configurable fold depth, and alternating human/AI contribution.

**Architecture:** Static single-page app (Vite + React + TypeScript + Tailwind). No backend for MVP. Claude SDK called directly from browser with user-supplied API key stored in `localStorage`. Tape state persisted to `localStorage`. Gemini added in Phase 2 via same pattern. All drift/scoring computed client-side.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS, `@anthropic-ai/sdk` (browser), `@google/generative-ai` (Phase 2), `@xenova/transformers` for embedding-based drift scoring (optional, Phase 3 fallback: Jaccard similarity).

**Target deployment:** `tools.snackdriven.com/corpse` (static hosting).

---

## S — Specification (what we're building)

Source spec: `C:\Users\bette\Downloads\exquisite-corpse-spec.md`. Key invariants:

1. **The Fold is sacred.** Each contributor sees only the last N lines. This is the entire point. Any leak of earlier context is a bug.
2. **Drift is a feature.** Never normalize toward coherence. No "continuity helpers."
3. **The Tape is the artifact.** Single scrolling strip, visually progressive fade on older segments, unfold-all reveal.
4. **Per-turn system prompt is fixed** (spec §Prompt Architecture). Tone hint is the only variable injected.
5. **Storage is localStorage-only** for MVP. Export = copy text or download JSON.

**Out of scope for this plan:** multiplayer sync, server-side history, auth, analytics.

---

## P — Pseudocode (core loop)

```
SESSION = {
  seed: string,
  foldDepth: 1..5,
  mode: 'alternating' | 'auto' | 'custom',
  rotation: ['human', 'claude', 'claude', 'gemini', ...],
  toneHint: 'dark'|'absurd'|'clinical'|'lyrical'|'none',
  segments: Segment[]
}

Segment = { id, author: 'human'|'claude'|'gemini', text, createdAt }

loop:
  nextAuthor = rotation[segments.length % rotation.length]
  visibleContext = lastNLines(segments[-1].text, foldDepth)

  if nextAuthor == 'human':
    await userInput(visibleContext)
  else:
    streamFromModel(nextAuthor, visibleContext, toneHint)

  segments.push(newSegment)
  persist(SESSION)
  computeDriftScore(segment, seed)  // phase 3
```

---

## A — Architecture

### Module layout

```
src/
├── main.tsx                    # Vite entry
├── App.tsx                     # Root + session provider
├── state/
│   ├── session.ts              # useSession hook, localStorage sync
│   └── types.ts                # Segment, Session, Mode, Tone
├── engine/
│   ├── fold.ts                 # lastNLines(text, n) — pure
│   ├── rotation.ts             # nextAuthor(session) — pure
│   ├── prompts.ts              # buildSystemPrompt(toneHint)
│   ├── claude.ts               # streamClaude(context, tone)
│   ├── gemini.ts               # streamGemini(context, tone)    [Phase 2]
│   └── drift.ts                # similarity(a, b)                [Phase 3]
├── ui/
│   ├── Tape.tsx                # scrolling strip
│   ├── SegmentCard.tsx         # one turn's card w/ fade
│   ├── FoldIndicator.tsx       # "▼ FOLD (3 lines)"
│   ├── HumanInput.tsx          # textarea at bottom of tape
│   ├── SeedScreen.tsx          # initial config
│   ├── DriftMeter.tsx          # signal bar                      [Phase 3]
│   └── UnfoldModal.tsx         # full reveal
├── lib/
│   ├── storage.ts              # localStorage wrapper
│   └── export.ts               # toPlaintext, toJSON, toHTML
└── index.css                   # Tailwind
```

### Critical design decisions

- **Fold enforcement at engine boundary.** `streamClaude()` takes `visibleContext: string`, never the full session. Impossible to leak by construction.
- **Streaming via SSE.** `claude.ts` yields tokens; UI appends live.
- **No server.** User's API key in `localStorage` (clear warning on seed screen). Phase 5 adds optional proxy.
- **Pure engine, reactive UI.** All `engine/*` files are pure and independently testable.

---

## R — Refinement (phased delivery)

### Phase 0 — Scaffold (sequential, foundational)
Everything downstream depends on this. Do first.

### Phase 1 — MVP (spec §MVP Scope)
Seed → alternating YOU/CLAUDE → fold rendering → unfold reveal → copy.

### Phase 2 — Multi-voice (Gemini + rotations)
Second AI voice + auto/custom rotation modes.

### Phase 3 — Drift scoring + mutation timeline
Semantic similarity, signal bar, timeline annotation.

### Phase 4 — Tone hints + export polish
Tone selector, mutation report export, styled HTML export.

### Phase 5 — Share links + hosting
Compress session → URL fragment; deploy to `tools.snackdriven.com/corpse`.

---

## Parallel Tracks

After Phase 0 + Phase 1 Task 3 (engine scaffold) land, these tracks are independent:

| Track | Owner (agent) | Depends on | Phases covered |
|---|---|---|---|
| **A: Engine** (fold, rotation, prompts, claude, gemini, drift) | general-purpose | Phase 0 | 1, 2, 3 engine code |
| **B: UI/Tape** (Tape, SegmentCard, FoldIndicator, fade CSS) | frontend-design + general-purpose | Phase 0 | 1, 2 visual |
| **C: State + Storage** (session hook, localStorage, export) | general-purpose | Phase 0 | 1, 4 export |
| **D: Tests + CI** (Vitest setup, engine unit tests, Playwright smoke) | general-purpose | Phase 0 | all |
| **E: Styling + Theme** (Tailwind config, tape blur/fade math, typography) | frontend-design | Phase 0 | 1, 2 visual |

**Dispatch pattern:** After Phase 0 completes, open 3–5 subagents via `superpowers:dispatching-parallel-agents`, one per track. Coordinate at Phase 1 assembly checkpoint.

Within Phase 2–4, feature flags are fully independent — Gemini voice, drift scoring, tone hints, and export formats can all ship in parallel worktrees after Phase 1 integration is green.

---

## Task List

### Phase 0 — Scaffold

#### Task 0.1: Initialize Vite + React + TS

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`

**Steps:**
1. Run `npm create vite@latest . -- --template react-ts` (accept overwrite of empty dir).
2. Install Tailwind: `npm i -D tailwindcss@3 postcss autoprefixer && npx tailwindcss init -p`. Configure `tailwind.config.js` with `content: ['./index.html','./src/**/*.{ts,tsx}']`. Add Tailwind directives to `src/index.css`.
3. Install runtime deps: `npm i @anthropic-ai/sdk`.
4. Replace `App.tsx` with a placeholder rendering "Exquisite Corpse Machine".
5. Run `npm run dev` — verify localhost renders placeholder.
6. Commit: `chore: scaffold vite+react+ts+tailwind`.

#### Task 0.2: Vitest + Playwright setup

**Files:**
- Create: `vitest.config.ts`, `tests/setup.ts`, `playwright.config.ts`, `e2e/smoke.spec.ts`

**Steps:**
1. `npm i -D vitest @testing-library/react @testing-library/jest-dom jsdom @playwright/test`.
2. `vitest.config.ts` with `environment: 'jsdom'`, setup file.
3. Add scripts: `"test": "vitest"`, `"test:e2e": "playwright test"`.
4. Write one placeholder test in `src/engine/fold.test.ts` that imports a not-yet-existent `fold` (expect RED).
5. Write Playwright smoke test hitting `/` and checking `document.title === 'Exquisite Corpse Machine'`.
6. Commit: `chore: wire up vitest + playwright`.

#### Task 0.3: Types + empty engine modules

**Files:**
- Create: `src/state/types.ts`, `src/engine/{fold,rotation,prompts,claude}.ts` (empty exports)

**Steps:**
1. Define `Segment`, `Session`, `Mode`, `Tone`, `Author` in `types.ts`.
2. Export empty stubs from each engine file so Track A/B/C can import without circular errors.
3. Run `npm run build` — verify clean.
4. Commit: `chore: type skeleton and engine stubs`.

**⟶ PARALLELIZATION CHECKPOINT.** After 0.3, dispatch Tracks A–E as parallel subagents.

---

### Phase 1 — MVP

#### Task 1.1 [Track A]: `fold.ts` — lastNLines

**Files:** `src/engine/fold.ts`, `src/engine/fold.test.ts`

**Write tests first (RED):**
```ts
describe('lastNLines', () => {
  it('returns all lines when text has ≤ n lines', () => {
    expect(lastNLines('a\nb', 5)).toBe('a\nb');
  });
  it('returns exactly the last n lines', () => {
    expect(lastNLines('a\nb\nc\nd', 2)).toBe('c\nd');
  });
  it('treats sentence-level fragments as lines when requested', () => {
    // spec is ambiguous: default to newline-delimited. Document this choice.
    expect(lastNLines('one. two. three.', 1)).toBe('one. two. three.');
  });
  it('handles empty input', () => {
    expect(lastNLines('', 3)).toBe('');
  });
});
```
Implement → GREEN → commit `feat(engine): fold/lastNLines`.

#### Task 1.2 [Track A]: `rotation.ts` — nextAuthor

**Files:** `src/engine/rotation.ts`, `.test.ts`

Tests: alternating mode cycles human→claude→human; custom rotation respects array; rotation wraps correctly at segment count 0, 1, N. Implement → commit.

#### Task 1.3 [Track A]: `prompts.ts` — buildSystemPrompt

Verbatim implementation of spec §Prompt Architecture. `buildSystemPrompt(toneHint)` returns the fixed template with `[TONE_HINT]` substituted (or `"follow your instincts"` when `none`). Test: snapshot test on output for each tone. Commit.

#### Task 1.4 [Track A]: `claude.ts` — streamClaude

**Files:** `src/engine/claude.ts`, `.test.ts` (mock fetch)

Signature: `streamClaude(context: string, tone: Tone, apiKey: string): AsyncIterable<string>`.
- Uses `@anthropic-ai/sdk` with `dangerouslyAllowBrowser: true`.
- Model: `claude-sonnet-4-6`.
- System prompt from `buildSystemPrompt(tone)`.
- User message = `context` verbatim. **Never** include session history.
- Yields text deltas.

Test with mocked stream. Commit.

#### Task 1.5 [Track C]: `state/session.ts` + storage

Zustand-less: plain `useReducer` + `useEffect` localStorage persist. Actions: `seed`, `appendSegment`, `updateStreamingSegment`, `clear`. Tests: reducer purity, localStorage round-trip. Commit.

#### Task 1.6 [Track B]: `SeedScreen.tsx`

Form: seed textarea, fold depth slider (1–5), API key input (stored to `localStorage`, with warning copy). Submit → `session.seed(...)`. Tests via RTL. Commit.

#### Task 1.7 [Track B]: `Tape.tsx` + `SegmentCard.tsx`

Vertical scroll container. Each segment is a card with author label. Older cards get progressive Tailwind `blur-[Npx]` and `opacity-X` based on distance from newest. Document the fade formula in a comment (it's non-obvious). Commit.

#### Task 1.8 [Track B]: `FoldIndicator.tsx` + `HumanInput.tsx`

`FoldIndicator` renders `▼ FOLD (${n} lines visible)` between cards. `HumanInput` shows the current visible context (fold-respecting), a textarea, and a "pass to Claude" button. Commit.

#### Task 1.9 [assembly]: Wire it up in `App.tsx`

Glue SeedScreen → Tape → rotation-driven turn loop. On Claude turn: pipe `streamClaude` deltas into `updateStreamingSegment`. Manual test: seed → claude turn streams → your turn appears → submit → claude turn. Commit.

#### Task 1.10 [Track D]: Playwright smoke for MVP

E2E: seed input, mock Claude response, assert tape renders two segments and fold indicator. Viewport 1920×1080 per global rule. Commit.

#### Task 1.11 [Track C]: Copy full tape + JSON export

`lib/export.ts`: `toPlaintext(session)`, `toJSON(session)`. Buttons in UI. Tests. Commit.

**Phase 1 exit criteria:** Manual test of full MVP flow passes. All Vitest + Playwright green.

---

### Phase 2 — Multi-voice (parallel with Phase 3 after Phase 1 ships)

#### Task 2.1 [Track A]: `gemini.ts` — streamGemini
Mirror `claude.ts` using `@google/generative-ai`. Same signature. Independent test file.

#### Task 2.2 [Track A]: Extend rotation for `'auto'` and `'custom'`
Add rotation presets: `AI→AI→AI`, `YOU→AI→AI→YOU`, custom array. Tests first.

#### Task 2.3 [Track B]: Mode selector in SeedScreen
Radio group + custom rotation builder UI.

#### Task 2.4 [assembly]: Dual-model turn dispatcher
`App.tsx` dispatches to `streamClaude` or `streamGemini` based on rotation. No model knows the other exists.

---

### Phase 3 — Drift scoring (independent of Phase 2; parallel track)

#### Task 3.1 [Track A]: `drift.ts` — similarity
Start with Jaccard over token sets (cheap, good enough). Optional: `@xenova/transformers` for cosine-sim on embeddings. Tests against hand-scored fixtures.

#### Task 3.2 [Track B]: `DriftMeter.tsx`
Signal-bar component. Green→amber→red gradient keyed to score. Placed in tape header.

#### Task 3.3 [Track B]: Mutation timeline overlay
Small inline chart next to unfold button showing per-turn drift delta. Click a spike → scrolls tape to that segment.

---

### Phase 4 — Tone hints + export polish

#### Task 4.1 [Track A+B]: Tone selector on SeedScreen
Dropdown feeding `session.toneHint`. Never displayed during human turns (spec: would contaminate the fold).

#### Task 4.2 [Track C]: Mutation report export
Annotated HTML: each segment + its drift delta + author. Styled for readability.

#### Task 4.3 [Track E]: Styled HTML tape export
Standalone self-contained HTML file (inline CSS) reproducing the tape's look.

---

### Phase 5 — Share + deploy

#### Task 5.1 [Track C]: Share link encoder
`lib/share.ts`: compress session JSON → base64 → URL fragment. Read on load. Cap at ~30KB (URL limit). If oversized, fall back to "export JSON + share file."

#### Task 5.2 [deployment]: Static build + host
`npm run build` → upload `dist/` to `tools.snackdriven.com/corpse`. Verify 404 fallback.

---

## C — Completion checklist

- [ ] Spec invariants 1–5 preserved (fold never leaks, drift celebrated, tape scrolls, prompts verbatim, localStorage-only)
- [ ] All engine modules have ≥90% test coverage
- [ ] Playwright E2E covers: seed → alternating → unfold → copy → share-link round trip
- [ ] Manual comedy-writing use case from spec §The Comedy Writing Use Case runs end-to-end
- [ ] Deployed to `tools.snackdriven.com/corpse`
- [ ] README documents the "drift is a feature" stance so future contributors don't "fix" it

---

## Parallel Execution Plan (concrete)

**Sequential prefix:** Tasks 0.1 → 0.2 → 0.3 (must be done first, one engineer).

**After 0.3 — dispatch 5 parallel subagents:**

```
Agent A (engine):    Tasks 1.1 → 1.2 → 1.3 → 1.4
Agent B (UI):        Tasks 1.6 → 1.7 → 1.8
Agent C (state):     Task 1.5 → 1.11
Agent D (tests):     Task 1.10 (waits for A+B handoff)
Agent E (styling):   polish tape fade CSS, Tailwind theme
```

**Assembly checkpoint:** Task 1.9 runs after A, B, C report done. Then Phase 1 ships.

**After Phase 1:**

```
Agent A2 (multi-voice):  Phase 2
Agent A3 (drift):        Phase 3
Agent C2 (export):       Phase 4.2–4.3
```

All three are independent codepaths; merge conflicts limited to `App.tsx` wiring and SeedScreen additions (small surface, easy to resolve).

---

## Execution Handoff

Plan saved to `docs/plans/2026-04-14-exquisite-corpse-machine.md`. Two options:

1. **Subagent-Driven (this session)** — I dispatch fresh subagent per task with code review between tasks. Fast feedback, all in this chat.
2. **Parallel Session (separate)** — Open a new session in a git worktree, use `superpowers:executing-plans` for batch execution with checkpoints.

**Recommendation for this plan:** Subagent-driven for Phase 0, then parallel worktrees per Track once Phase 0 Task 3 lands. Which do you want?
