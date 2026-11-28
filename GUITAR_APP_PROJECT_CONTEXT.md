# Guitar Composition App — Project Context

> Updated 2026-11-28 after phase 8 (real guitar sound). This file describes the app
> **as built**. The original prototype spec (Next.js 15, setInterval playback,
> popup PDF, unverified chord voicings) is in git history; the decisions below
> replace it. Working agreements for coding sessions live in `CLAUDE.md`.

## Overview

A standalone web application for composing and experimenting with classical
guitar fingerpicking patterns against chord progressions. Built for personal
use by a classical guitarist. Two modes of use:

- **Composing sandbox**: build sections with progressions and patterns, hear them played back.
- **Practice mode**: play along on a real guitar with a metronome click.

**Repo:** https://github.com/sanchoelperro/guitar-pattern (branch `main`)
**Live:** deployed on Vercel (auto-deploys from `main`); tested by the user
2026-11-27, and the guitar sound on 2026-11-28.

---

## Tech Stack (actual versions)

| Layer | Choice |
|---|---|
| Framework | Next.js 16.4.6, App Router, React 19.3, TypeScript strict mode |
| Styling | Tailwind CSS 4.3, CSS-first (`@import "tailwindcss"`) via `@tailwindcss/postcss` |
| Linting | ESLint 9 flat config (`npm run lint`) |
| Tests | Vitest 5, unit tests for pure `lib/` code (`npm test`) |
| Audio | Web Audio API, no library; real nylon-guitar MP3 samples in `public/` |
| Diagrams | HTML Canvas, no library |
| Deployment | Vercel, deployed from the GitHub repo; every push to `main` redeploys |
| Future | Desktop packaging (Electron or Tauri) |

No backend, no database, no extra UI libraries. Fully client-side. Work is
saved in the browser's localStorage. PDF export uses the browser's print dialog.

Commands: `npm run dev` (http://localhost:3000), `npm test`, `npm run lint`,
`npm run build`.

---

## Features

### Composition structure
- A composition is a list of **sections** (Intro, Verse, Chorus …), plus a
  shared BPM and playback mode.
- Each section has its own **name, chord progression, fingerpicking pattern
  and repeat count** (1–8). Limits: 12 sections, 16 chords per section,
  16 counts per pattern.
- Section tabs: add, rename, set repeats, move left/right, duplicate, delete
  (never the last one; asks before deleting a section that has chords).

### Chord input
- Click chords in a palette (major row, minor row) to append them to the
  selected section's progression; remove with × on each pill, or Clear.
- Library: **C, D, E, F, G, A** (major) and **Am, Em, Dm, Bm** (minor).

### Chord diagrams
- Classic 6-string grid drawn on canvas: dots with left-hand finger numbers
  (1–4), ○ open, × muted, thick nut line.
- **Barres are derived from the data**: the same finger on several strings at
  the same fret draws one bar (small F, Bm).
- Chords above fret 4 would start lower on the neck with a "5fr"-style label
  and no nut (supported, unused by the current library).

### Fingerpicking patterns (MelBay notation)
- Each column = one count (1, +, 2, +, …); top = string number
  (6 = low E … 1 = high e), below = right-hand finger in bold.
- Several notes in one column = plucked together (e.g. `61` / `pa`).
- **p** = thumb, **i** = index, **m** = middle, **a** = ring (pima, not T/R).
- Input: six **presets** in one click, or the **string × finger grid** for the
  selected count. Rule: within one count a string is plucked by at most one
  finger, and a finger plucks at most one string (assigning a finger moves it).
- Add, remove or clear counts; the preset matching the current pattern is highlighted.

### Playback
- **Guitar** mode: real nylon-string classical guitar recordings (see
  Playback Engine). Strings ring until re-plucked or re-fretted.
- **Click** mode: metronome only, ticking on the numbered counts, with a
  higher accent on count 1 of each chord.
- BPM slider 40–200. Tempo, pattern and chord edits apply live while playing.
- The playing section tab shows ▶; the playing chord pill and count are
  highlighted when that section is on screen.

### Export
- **PDF only**, MelBay-style sheet, via the browser's print dialog ("Save as PDF").
- Export button opens an inline title prompt (max 60 chars). The title is the
  sheet heading and the suggested file name (Windows-unsafe characters replaced).
- Sheet: title, form line (e.g. "Verse ×2 → Chorus") when there are several
  sections, chord diagrams (each chord once), then each section's chord pills
  and pattern table, the p/i/m/a and string legend, and a footer with the date.
- No BPM on the sheet (decided).

### Persistence
- The composition and the last export title are saved to localStorage on
  every change and restored on load. "New composition" resets (with a confirmation).

---

## Chord Library (verified)

Single source of truth per chord in `lib/chordData.ts`: six fret values and
six left-hand fingers, ordered **low E → high e**. `null` = muted, `0` = open.
The diagram and the audio are both derived from this; nothing else stores chord shapes.

| Chord | Frets (E A D G B e) | Fingers | Notes |
|---|---|---|---|
| C  | x 3 2 0 1 0 | – 3 2 – 1 – | |
| D  | x x 0 2 3 2 | – – – 1 3 2 | |
| E  | 0 2 2 1 0 0 | – 2 3 1 – – | |
| F  | x x 3 2 1 1 | – – 3 2 1 1 | small F (classical); finger 1 mini-barre on B + e |
| G  | 3 2 0 0 0 3 | 3 2 – – – 4 | "3-2-4" fingering, moves easily to C |
| A  | x 0 2 2 2 0 | – – 1 2 3 – | |
| Am | x 0 2 2 1 0 | – – 2 3 1 – | |
| Em | 0 2 2 0 0 0 | – 1 2 – – – | |
| Dm | x x 0 2 3 1 | – – – 2 3 1 | |
| Bm | x 2 4 4 3 2 | – 1 3 4 2 1 | barre at fret 2, A string to high e |

- Verified against Classical Guitar Shed, Guitar World, Tabs4Acoustic and
  others (URLs cited in `lib/chordData.ts`). The prototype had errors in
  C, D, A, Am, Dm, F and Bm (wrong strings, a finger "above the nut" on D,
  low E open instead of muted).
- `lib/chordData.test.ts` checks every voicing musically: only chord tones,
  all three triad tones present, root as the lowest note, a finger on every
  fretted string. **Don't change a voicing without a cited source.**

---

## Preset Patterns

Defined in `lib/patternPresets.ts`. Classical convention: p = bass strings,
i = string 3, m = string 2, a = string 1 (the prototype had i/m swapped in
the first four presets).

| Preset | Counts (string + finger) |
|---|---|
| p-i-m-a  | 5p · 3i · 2m · 1a |
| p-i-m-i  | 5p · 3i · 2m · 3i |
| pi-m-a-m | 6p+3i · 2m · 1a · 2m |
| Waltz    | 5p · 3i · 2m · 5p · 2m · 3i |
| Arpeggio | 6p · 3i · 2m · 1a · 2m · 3i |
| pa-i-m-i | 6p+1a · 3i · 2m · 3i |

**Muted strings in playback:** if a pattern plucks a string the chord mutes
(C, A, Am, Bm mute string 6; D, Dm, F mute 5 and 6), **p** moves to the chord's
lowest sounding string (its root), **i/m/a** on a muted string are skipped, and
a string never sounds twice in one count (`resolveBeatNotes` in `lib/playback.ts`).

---

## String Reference

| String | Note | Open pitch | Description |
|---|---|---|---|
| 6 | E | E2 82.41 Hz | low E (thickest) |
| 5 | A | A2 110 Hz | |
| 4 | D | D3 146.83 Hz | |
| 3 | G | G3 196 Hz | |
| 2 | B | B3 246.94 Hz | |
| 1 | e | E4 329.63 Hz | high e (thinnest) |

Frequencies are computed exactly from A4 = 440 Hz:
`440 × 2^((midi − 69) / 12)`, with open-string MIDI numbers 40, 45, 50, 55, 59, 64
plus the fret number (`lib/audioEngine.ts`).

---

## Playback Engine

- **Timing model:** pattern slots are eighth notes (1 + 2 +); BPM counts the
  numbered beats, so one slot = `60 / bpm / 2` seconds. Each chord lasts one
  pass of its section's pattern; the progression plays `repeats` times; then
  the next section; after the last section it loops. Sections without chords
  are skipped.
- **Look-ahead scheduler** (`lib/scheduler.ts`), not setInterval: a 25 ms
  timer books every step due in the next 100 ms at exact times on
  `AudioContext.currentTime`, so a busy page never makes notes late. Each step's
  time is computed just before booking, so tempo changes apply to the next step.
  After a long pause (background tab) it skips ahead instead of bursting.
- **Guitar sound** (`lib/guitarSampler.ts`, `lib/guitarSamples.ts`): 19 MP3
  recordings E2-B4 of a Yamaha classical guitar (quartertone, Freesound,
  CC BY 4.0, via tonejs-instruments; credited in the page footer and
  `public/samples/guitar-nylon/CREDITS.md`). Each pitch plays the nearest
  recording retuned by `playbackRate` (at most one semitone for our chords).
  Leading MP3 silence is skipped so notes land on the beat.
- **Expression** (`lib/expression.ts`): p louder than i/m/a, ±8 % random
  loudness, notes of one count spread 8 ms per string from the bass up. One
  voice rings per string; re-plucking it, or a chord change that moves its
  fret, damps it in about 40 ms.
- **Loading:** recordings download when the page opens and are decoded on the
  first Play. In Guitar mode the button shows "Loading…" (disabled) until
  they're ready; Click mode starts at once and loads them in the background.
  A failed download is retried once; if it still fails, Guitar mode uses a
  simple triangle tone and shows a notice.
- **Output** (`lib/synth.ts`): each play session has an input bus (dry + a
  generated ~1.2 s room reverb at low mix) into a master gain that Stop fades
  out, then a limiter so full chords never clip. Click = short sine tick
  (1000 Hz, accent 1500 Hz), dry.
- The `AudioContext` is created on the first Play click (browser autoplay rules).
- UI highlights are delayed to match the booked audio time.

---

## PDF Export

- No popup window. `components/PrintView.tsx` is always in the page but hidden
  on screen (`hidden print:block`); the editor is `print:hidden`. The Export
  button and a plain Ctrl+P both print the sheet.
- Flow: title prompt → clean the title → render it into the print view
  immediately (`flushSync`) → set `document.title` to the safe file name →
  `window.print()` → restore the title on `afterprint`.
- Chord diagrams print straight from canvas at 4× resolution; no image conversion.
- Print CSS in `app/globals.css`: 15 mm `@page` margin, `print-color-adjust: exact`
  so the teal pills and dots survive. Paper size follows the printer settings.
- The prototype's popup failure was an artifact-sandbox limit; it doesn't apply here.

---

## Persistence

- localStorage keys: `guitarPattern.composition` → `{ version, composition }`,
  and `guitarPattern.exportTitle`.
- **Save format v2** (sections). v1 saves (single progression) are upgraded to
  one section named "Main" on load.
- Saved data is untrusted: it's validated field by field (unknown chords and
  invalid notes dropped, BPM and repeats clamped, duplicate ids fixed,
  defaults for anything unusable). Storage errors never break the app.
- The composer renders in the browser only (`dynamic(..., { ssr: false })` in
  `components/ComposerLoader.tsx`), so it can read storage on its first render
  with no hydration mismatch and no flash of default content.

---

## Project Structure

```
app/
  layout.tsx            root layout, fonts, metadata
  page.tsx              header + ComposerLoader + sample credit footer
  globals.css           Tailwind import, theme fonts, print CSS
components/
  ComposerLoader.tsx    client-only loader for Composer
  Composer.tsx          owns state, selected section, export; lays out the screen
  Transport.tsx         Play/Stop (Loading…), Guitar/Click, BPM slider
  SectionBar.tsx        section tabs + selected-section controls
  ChordPalette.tsx      chord buttons
  ChordProgression.tsx  removable chord pills
  ChordDiagram.tsx      one canvas diagram
  ChordDiagramRow.tsx   diagrams for distinct chords
  PatternEditor.tsx     presets, count slots, count controls
  BeatSlot.tsx          one MelBay column
  StringFingerGrid.tsx  string × finger editor for one count
  ExportButton.tsx      export button + title prompt
  PrintView.tsx         printed MelBay sheet
  PatternTable.tsx      pattern table for print
hooks/
  useComposition.ts     composition state + actions, load/save
  usePlayback.ts        scheduler + sample loading, per-string voices, highlight position
lib/                    pure logic (tested) unless noted
  chordData.ts          verified chord voicings (single source of truth)
  chordDiagram.ts       ChordShape → dots, barres, ○/×, base fret
  patternPresets.ts     preset patterns
  patternEditing.ts     toggle notes, add/remove/clear counts
  counts.ts             1 + 2 + labels
  composition.ts        defaults, per-section chord/pattern edits, BPM, mode
  sections.ts           add/rename/repeats/duplicate/move/delete sections
  audioEngine.ts        frequency math
  playback.ts           timing, loop position, muted-string rule, when Play waits for samples
  scheduler.ts          look-ahead scheduler
  guitarSamples.ts      pitch → nearest recording + playback rate
  expression.ts         finger dynamics, beat spread, chord-change damping
  guitarSampler.ts      fetch/decode/play recordings (browser) + leading-silence trim
  synth.ts              output + reverb, click, fallback tone (browser)
  storage.ts            versioned save/load and validation
  exportTitle.ts        title cleanup, safe file name
  printDocument.ts      print with suggested file name (browser)
types/index.ts          shared types
```

Each pure `lib/*.ts` with logic has a `*.test.ts` beside it (130 tests).

---

## Key TypeScript Types

```typescript
type StringNumber = 1 | 2 | 3 | 4 | 5 | 6;     // 6 = low E … 1 = high e
type LeftHandFinger = 1 | 2 | 3 | 4;
type RightHandFinger = 'p' | 'i' | 'm' | 'a';

type ChordName = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'Am' | 'Em' | 'Dm' | 'Bm';

type ChordShape = {
  name: ChordName;
  frets: FretTuple;      // 6 × (number | null), low E → high e
  fingers: FingerTuple;  // 6 × (LeftHandFinger | null)
};

type Note = { stringNumber: StringNumber; finger: RightHandFinger };
type Beat = Note[];      // several notes = plucked together
type Pattern = Beat[];

type PlaybackMode = 'synth' | 'metro';  // 'synth' is shown as "Guitar" (kept for saved data)

type Section = {
  id: string;            // stable identity (React keys, selection)
  name: string;
  progression: ChordName[];
  pattern: Pattern;
  repeats: number;       // 1–8
};

type CompositionState = {
  sections: Section[];
  bpm: number;           // 40–200
  mode: PlaybackMode;
};
```

---

## Build History

| Phase | Delivered |
|---|---|
| 1 | Scaffold (Next 16, Tailwind 4 via PostCSS), types, verified chord data, presets, frequency math |
| 2 | ChordDiagram (canvas, derived barres), BeatSlot |
| 3 | Composition state hook, chord palette, progression, diagram row |
| 4 | Pattern editor (presets + string × finger grid); Vitest added |
| 5 | Audio playback + metronome with look-ahead scheduler, transport |
| 6 | PDF export via print view + `window.print()`, title prompt |
| 7A | localStorage persistence, remembered export title, New composition |
| 7B | Multi-section compositions with repeats, save format v2 |
| — | Pushed to GitHub and deployed to Vercel; user tested the live site |
| 8 | Real classical guitar sound: recorded samples, string damping, expression, reverb, limiter; then review polish (Click mode doesn't wait for samples, download retry, cached reverb). Design and plan in `docs/superpowers/` |

---

## Backlog

- [x] Deploy to Vercel
- [x] Real classical guitar sound (user feedback: the synth didn't sound like a guitar)
- [ ] Further improvements from the user's feedback on the live site
- [ ] Richer guitar samples if ever needed: the original quartertone recordings
      have 5 loudness layers and per-string recordings (more work, larger files)
- [ ] Expand the chord library (7ths, sus2, sus4, add9, diminished, augmented);
      each voicing needs a cited source, and higher-position diagrams are already supported
- [ ] Staff notation export using VexFlow
- [ ] Import/export compositions as JSON files (the save-format validation can be reused)
- [ ] Tempo tap button alongside the BPM slider
- [ ] Desktop packaging (Electron or Tauri)

---

## Notes for Future Sessions

Read `CLAUDE.md` first: it holds the working agreements (explain React concepts
with C# analogies, one phase at a time, small files, cited chord sources,
tests + lint + build before committing) and the data conventions. For the
guitar sound's reasoning (why recordings, which source, the licence), see
`docs/superpowers/specs/2026-11-28-real-guitar-sound-design.md`.
