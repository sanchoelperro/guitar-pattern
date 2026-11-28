# Guitar Pattern — guidance for Claude sessions

@AGENTS.md

## Project summary

Personal, fully client-side web app for classical guitar composition:
pick chords from a palette into a progression, pick or edit a MelBay-style
fingerpicking pattern (string numbers + p/i/m/a), hear it played back
(synth or metronome click), and export a MelBay-style PDF via the browser's
print dialog.

`GUITAR_APP_PROJECT_CONTEXT.md` is the up-to-date project overview (features,
verified chord table, playback/export/persistence design, structure, backlog).
Keep it in sync when a feature or decision changes. This file holds the
working agreements and conventions.

Repo: https://github.com/sanchoelperro/guitar-pattern (branch `main`, remote
`origin`). This repo is nested inside another git repo at `C:\Projects`;
always run git commands from this folder.

## Tech stack (actual versions)

- Next.js 16.4.6 (App Router), React 19.3, TypeScript strict mode
  (the spec says Next 15; create-next-app@latest gave 16).
- Tailwind CSS v4.3, CSS-first: `@import "tailwindcss"` in `app/globals.css`,
  wired via `@tailwindcss/postcss` in `postcss.config.mjs`.
  create-next-app 16.4 defaults to a `@tailwindcss/turbopack` loader in
  `next.config.ts`; we deliberately replaced it with the PostCSS plugin.
- ESLint 9 flat config (`eslint.config.mjs`); run with `npm run lint`
  (`next lint` no longer exists).
- Vitest 5 for unit tests of pure `lib/` code only (no jsdom/React Testing
  Library). Tests sit next to the code as `lib/*.test.ts`; `npm test` runs
  once, `npm run test:watch` watches. `@/` paths resolve via Vite's built-in
  `resolve.tsconfigPaths`. `@types/node` is ^24 to match local Node 24
  (Vitest 5 requires >= 22).
- No backend, no database, no extra UI libraries.
  Web Audio API for sound, Canvas for chord diagrams.

## Working agreements

- The user is a senior .NET developer (C#, WPF, SQL Server), newer to React/
  Next.js. Before coding each phase, briefly explain the React/Next.js
  concepts it uses, with C# analogies where helpful.
- Work in phases. Finish ONE phase, then stop and report: files created and
  why, how to run and verify, and a preview of the next phase. Wait for the
  user's go-ahead before starting the next phase.
- Maintainability first: small files, clear names, comments on anything
  non-obvious. No clever abstractions.
- For setup commands and versions, check the official Next.js / Tailwind docs
  rather than memory, and report what was found.
- Windows laptop. If `npm install` fails with an SSL error, tell the user;
  do not change npm config.
- Commit at the end of each phase with a clear message. Push to GitHub only
  when the user asks.
- Run `npm test`, `npm run lint` and `npm run build` before declaring a phase
  done. Keep logic in pure `lib/` functions (state in, new state out) so it
  can be tested; components stay thin.

## Data conventions

- String numbers follow MelBay: 6 = low E ... 1 = high e.
- A chord is ONE `ChordShape` in `lib/chordData.ts`: `frets` and `fingers`,
  each six entries ordered low E -> high e (index 0 = string 6).
  `null` fret = muted, `0` = open. Diagram dots, barres, ○/× and audio
  frequencies are all derived from this; never store chord data twice.
  Use `stringNumberToIndex()` in `lib/audioEngine.ts` to convert.
- A barre is implied when the same finger sits on several strings at the same
  fret; the diagram draws it from the lowest to the highest such string.
- Chord voicings were verified against published sources (cited in
  `lib/chordData.ts`). Do not change a voicing without a cited source.
- Approved voicing choices: small F (x x 3 2 1 1), G with 3-2-4 fingering,
  Bm as the x 2 4 4 3 2 barre.
- Right-hand fingers are p/i/m/a (not T/R). Presets follow the classical
  convention: p = bass strings, i = string 3, m = string 2, a = string 1.
- Muted strings in playback (`resolveBeatNotes` in `lib/playback.ts`): p on a
  muted string plays the chord's lowest sounding string (its root); i/m/a on
  a muted string are skipped; a string never sounds twice in one beat.

## Sections

- `CompositionState` = `{ sections: Section[], bpm, mode }`. Each `Section`
  has a stable `id` (React keys, selection), `name`, its own `progression`
  and `pattern`, and `repeats` (1-8). Max 12 sections; never fewer than 1.
- Chord/pattern edits take a `sectionId` (`lib/composition.ts`, via
  `updateSection`); list operations (add, rename, repeats, duplicate, move,
  delete) are in `lib/sections.ts`. Ids come from `newSectionId()`
  (Math.random based, because crypto.randomUUID needs a secure context).
- The selected section id is UI state in `Composer`, with a derived fallback
  to the first section. `PatternEditor` is keyed by section id so beat
  selection resets when switching sections.

## Playback model

- Pattern slots are eighth notes (1 + 2 +); BPM counts the numbered beats,
  so one slot = `60 / bpm / 2` s. Each chord lasts one pass of its
  section's pattern; the progression plays `repeats` times; then the next
  section; after the last section it loops. Sections with no chords are
  skipped (`positionAt` in `lib/playback.ts`).
- Metronome (Click mode) ticks on numbered counts, accent on count 1 of
  each chord. Guitar mode (stored as `"synth"`; the label changed, the
  saved value didn't) plays notes only.
- Timing uses a look-ahead scheduler (`lib/scheduler.ts`): a 25 ms timer
  books steps up to 100 ms ahead on `AudioContext.currentTime`. Never use
  setInterval for note timing. UI highlights are delayed to match.
- Sound generation is in `lib/synth.ts` (output + reverb, click, fallback
  tone) and `lib/guitarSampler.ts` (load/play recordings); `lib/audioEngine.ts`
  stays pure math. `hooks/usePlayback.ts` wires it together; audio objects
  live in refs.

## Guitar sound (samples)

- Guitar mode plays real nylon-guitar recordings: 19 MP3s (E2-B4) in
  `public/samples/guitar-nylon/`, by quartertone (Freesound, CC BY 4.0), via
  tonejs-instruments at a pinned commit. `CREDITS.md` there and the page
  footer are the required attribution; keep both if the files change.
- `lib/guitarSamples.ts`: pitch -> nearest recording + `playbackRate`
  (2^(semitones/12)); ties go to the lower recording, out-of-range clamps.
- `lib/expression.ts` (pure, `random` injected): p louder than i/m/a, ±8 %
  variation, 8 ms spread per string low -> high, and `stringsToDamp` (strings
  whose fret changes on a chord change). Tuning constants live there.
- `usePlayback` keeps one ringing voice per string: re-plucking a string or a
  chord change that moves its fret damps it (~40 ms). Decoded MP3s skip their
  leading silence (`leadingSilenceSeconds`) so notes stay on the beat.
- Bytes download on mount; decoding happens on the first Play, once per
  AudioContext (one shared promise). In Guitar mode the button shows
  "Loading…" (disabled) until then; Click mode starts at once and loads in
  the background (`needsSamplesBeforeStart`). A failed download is retried
  once (`retryOnce`); if that fails too, the whole visit uses the triangle
  fallback tone with a notice. Reverb is on notes only, not clicks; its
  impulse response is built once per context.
- The unmount cleanup resets every audio ref and state, so Fast Refresh in
  development leaves Play working.

## Persistence (localStorage)

- `lib/storage.ts`: key `guitarPattern.composition` holds
  `{ version: SAVE_VERSION, composition }`; key `guitarPattern.exportTitle`
  holds the last export title. All storage access is try/catch.
- Saved data is untrusted: `parseSavedComposition` validates field by field
  (drops unknown chords/invalid notes, clamps BPM, defaults the rest) and
  returns null for an unknown version. When the saved shape changes, bump
  `SAVE_VERSION` and add an upgrade path for the old version; don't just
  discard users' work. Current version is 2 (sections); v1 saves (single
  progression) are upgraded to one section named "Main".
- The Composer is rendered in the browser only (`components/ComposerLoader.tsx`,
  `dynamic(..., { ssr: false })`) so `useState(() => loadComposition() ?? DEFAULT)`
  can read storage on the first render with no hydration mismatch and no
  flash of defaults. Don't move storage reads into prerendered components.
- Saving: `useEffect(() => saveComposition(composition), [composition])`.

## PDF export

- No popup window. `components/PrintView.tsx` is always rendered but hidden
  on screen (`hidden print:block`); the editor UI is `print:hidden`. So the
  export button and a plain Ctrl+P both print the MelBay sheet.
- Export flow: title prompt -> `cleanTitle` -> `flushSync` the title into the
  print view -> `printDocument(suggestedFileName(title))`, which swaps
  `document.title` (the browser's default PDF file name) and restores it on
  `afterprint`. No BPM on the sheet. With several sections the sheet shows a
  "Form: Verse ×2 → Chorus" line, diagrams once for all chords, then each
  section's pills and pattern table.
- Chord diagrams print straight from canvas, drawn at 4x resolution
  (`minPixelRatio`); no toDataURL images needed.
- Print CSS lives in `app/globals.css` (`@page` margin, print-color-adjust
  so teal pills/dots survive printing).

## Structure

- `app/` routes (`page.tsx`, `layout.tsx`, `globals.css`)
- `components/` UI components (from Phase 2)
- `hooks/` React state/audio hooks (from Phase 3)
- `lib/` pure logic and data, no React
- `types/index.ts` shared types

## Phase plan

1. Scaffold, types, chord data, pattern presets, frequency math, placeholder page
2. Stateless components: ChordDiagram (canvas), BeatSlot
3. Composition state hook, chord palette, progression
4. Pattern editor (preset buttons + string × finger grid)
5. Audio playback + metronome with a look-ahead Web Audio scheduler (not setInterval)
6. PDF export: print stylesheet / dedicated print view + `window.print()`, with title prompt
   (the popup failure in the prototype was an artifact-sandbox limit)
7. localStorage persistence, then multi-section compositions

8. Real classical guitar sound: recorded samples, string damping, expression
   (design and plan in `docs/superpowers/`)

All eight phases are complete. Remaining ideas from the spec's backlog:
expand the chord library (7ths, sus, dim, aug; needs cited voicings and
higher-position diagrams), staff notation via VexFlow, JSON import/export,
tap tempo, desktop packaging.
