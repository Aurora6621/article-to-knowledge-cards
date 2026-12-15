# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project layout

Repository root holds planning/config artifacts; the actual Next.js app lives in `hooklab/` (this is also the Vercel Root Directory). Run all npm commands from `hooklab/`.

- `hooklab/AGENTS.md` is auto-generated/maintained by `next dev` (Next.js 16 agent rules). Its key point: this Next.js version has breaking changes vs. training data — consult `hooklab/node_modules/next/dist/docs/` before writing Next.js code. Keep its generated blocks intact rather than editing/removing them.
- `hooklab/README.md` covers setup, model/endpoint configuration, and deployment.

## Commands

Run from `hooklab/`:

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
npm run build
npm run start
npm run lint
npm test                     # vitest run, all tests
npm run test:watch
npm test -- lib/generate.test.ts          # single test file
npm test -- -t "test name"                # single test by name
```

Tests use Vitest + jsdom + React Testing Library, colocated as `*.test.ts(x)` next to source. No live API calls: tests inject fake clients/deps (e.g. `generateOne`'s `deps.client`, `createHookStream`'s `deps.generate`) and mock `fetch`.

## Architecture

Single-page Chinese UI app; no auth, no database. Favorites/history live only in browser `localStorage` (one key, `hooklab:v1`, versioned `StoredState`). API key stays server-side (`ANTHROPIC_API_KEY`, never `NEXT_PUBLIC_*`).

### Server generation pipeline

`app/api/hooks/route.ts` (POST) validates a `GenerationBrief` with Zod (`lib/schema.ts`), checks API key, and returns an NDJSON stream from `lib/hook-stream.ts`:
- `createHookStream` runs the 10 fixed `STYLES` through `runPool` (`lib/pool.ts`) at concurrency 5, with a global 50s deadline (`lib/config.ts`).
- Each style calls `generateOne` (`lib/generate.ts`): per-card 20s timeout, retries 429/529 up to 3 attempts (500ms/1500ms backoff) and MODEL_ERROR/INVALID_OUTPUT once, rejects hooks longer than 130% of the platform length range (`getLengthRange` in `lib/platforms.ts`).
- Events: `start`, `card`, `error`, `fatal` (INVALID_API_KEY aborts everything), `done`; contract in `lib/types.ts`.
- `app/api/hooks/regenerate/route.ts` returns a single card JSON via `generateOne` using `styleId` + `avoid` (existing hook texts).

`lib/generate.ts` has two output paths, chosen by `usesStructuredOutput()`:
- Anthropic official endpoint → SDK `messages.parse` with `zodOutputFormat` and `output_config.effort = "low"`.
- Non-Anthropic `ANTHROPIC_BASE_URL` (e.g. DeepSeek) → `messages.create` with JSON instruction text, then local `parseTextOutput`. Force with `HOOKLAB_STRUCTURED_OUTPUT=on|off`.
- Model resolution (`lib/anthropic.ts` `getModel()`): `HOOKLAB_MODEL` > `ANTHROPIC_MODEL` only if it starts with `claude-` > default `claude-opus-5-5`.

### Client orchestration

`lib/use-generation.ts` owns a generation run: POSTs to `/api/hooks`, parses the NDJSON stream (`lib/stream.ts`), dispatches into `generationReducer` (`lib/reducer.ts`, 10 `Slot`s: pending/card/error), and progressively persists cards/failures to localStorage via pure helpers in `lib/storage.ts` and `StorageProvider` (`lib/use-local-storage.ts`). A stale-response guard (`abortRef`) ignores old streams after cancel/restart. Progress is saved on `start`/`card`/`error` and finalized on `done`; incomplete generations stay visible in history. Storage write failures must degrade gracefully (warn, keep in-memory). `regenerate` replaces one slot and its stored card.

Pages: `app/page.tsx` → `GenerationScreen`; `app/favorites/page.tsx` and `app/history/page.tsx` read the same `StorageProvider` context. All UI text is Chinese; hook text follows the selected language; reasons are always Chinese.

### Content/domain definitions and duplicated enums

The domain vocabulary is duplicated deliberately across files and must stay in sync when adding values:
- Type unions in `lib/types.ts` (`Platform`, `ContentType`, `StyleId`, `Language`).
- Zod enums in `lib/schema.ts` (request validation + model output schema).
- Definitions: `lib/styles.ts` (10 styles driving parallel jobs; slot index maps to `STYLES[index]`), `lib/platforms.ts` (guides, default language, length ranges per platform/language), `lib/content-types.ts`.
- Prompt assembly and injection rules live in `lib/prompt.ts` (topic treated as material, not instructions). `lib/text.ts` counts CJK chars by code point vs. English words.

Tuning constants (timeouts, concurrency, token limit, effort, history/favorite caps) are centralized in `lib/config.ts`.

### UI / styling

Tailwind CSS 4 wired through `@tailwindcss/turbopack` in `next.config.ts` (`cacheComponents` and `partialPrefetching` enabled). Design tokens (paper/ink/accent/muted/line) and base styles are in `app/globals.css`. Keep the restrained visual system (no gradients/heavy shadows). Provider order in `app/layout.tsx`: ToastProvider → StorageProvider → AppShell. `use-local-storage.ts` intentionally disables `react-hooks/set-state-in-effect` for the mount-time localStorage read to avoid hydration mismatches.
