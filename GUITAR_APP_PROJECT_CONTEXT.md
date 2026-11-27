# Guitar Composition App — Project Context

## Overview

A standalone web application for composing and experimenting with classical guitar fingerpicking patterns against chord progressions. Built for personal use by a classical guitarist. The app serves two modes: a **composing sandbox** (build progressions and patterns, hear them played back) and a **practice mode** (play along in real time using a metronome click).

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript strict mode) |
| Styling | Tailwind CSS v4 |
| Deployment | Vercel |
| Repo | New standalone GitHub repo (personal account: `sanchoelperro`) |
| Editor | Cursor |
| Future | Desktop packaging (Electron or Tauri) — later phase |

No backend, no database. This is a fully client-side app. PDF export uses the browser's built-in print-to-PDF.

---

## Completed Decisions (Brainstorm Summary)

### Chord Input
- Click/select from a chord palette grid (no typing)
- Start with basic major and minor triads only
- Expandable over time to 7ths, sus, diminished, etc.

### Chord Diagrams
- Classic 6-string fretboard grid (like a guitar book)
- Shows finger numbers (1–4) as dots on frets
- Open strings shown as ○ above nut
- Muted strings shown as × above nut
- Right-hand p/i/m/a notation follows MelBay convention

### Fingerpicking Pattern System
- Follows **MelBay notation rules** (from published reference):
  - Each column = one count (1, +, 2, +, 3, +, 4, +)
  - Top of column = string number (6=low E, 5=A, 4=D, 3=G, 2=B, 1=high e)
  - Below = finger letter in bold (p, i, m, a)
  - Multiple items in same column = **plucked simultaneously** (e.g. `51` / `pa`)
  - We use **p** instead of T (thumb) and **a** instead of R (ring) to align with pima convention
- Two input modes:
  1. **Preset library** — common classical patterns selectable in one click
  2. **Custom editor** — a string × finger grid where each cell toggles a finger assignment per string per beat

### Playback
- **Synth mode** — synthesized triangle-wave guitar tones, notes derived from chord + string/fret data
- **Click mode** — metronome only (for playing along on real guitar)
- BPM slider (range 40–200)

### Composition Structure
- **Single loop** — one progression + one pattern repeating
- **Multi-section** — chain sections (Intro, Verse, Chorus, etc.) — **future phase**

### Export
- **PDF only** — MelBay-style formatted document
- On export click: prompt user for composition title → title becomes both the document heading and the suggested filename
- PDF contains: title, chord progression pills, chord diagrams (rendered from canvas → image), MelBay pattern table, p/i/m/a legend, footer
- No BPM on PDF (decided against)
- Uses browser print dialog → "Save as PDF"

### Future Phase
- Staff notation export using **VexFlow** (deferred — complex, better suited to Next.js migration)
- Multi-section composition structure
- Desktop packaging

---

## Current Chord Library (Basic Major & Minor)

```
C, D, E, F, G, A        ← major
Am, Em, Dm, Bm          ← minor
```

### Chord Finger Positions (left hand)

Each entry: `[fingerNumber, stringName, fretNumber]`

```javascript
const CHORD_DATA = {
  C:  { fingers:[[1,'B',1],[2,'D',2],[3,'A',3]], open:['E','G'], muted:[] },
  D:  { fingers:[[1,'e',2],[1,'B',2],[2,'G',3],[3,'D',0]], open:[], muted:['A','E'] },
  E:  { fingers:[[1,'G',1],[2,'A',2],[3,'D',2]], open:['e','B','E'], muted:[] },
  F:  { fingers:[[1,'e',1],[1,'B',1],[2,'G',2],[3,'D',3],[4,'A',3],[1,'E',1]], open:[], muted:[] },
  G:  { fingers:[[2,'A',2],[3,'E',3],[4,'e',3]], open:['B','G','D'], muted:[] },
  A:  { fingers:[[1,'B',2],[2,'D',2],[3,'G',2]], open:['e','A','E'], muted:[] },
  Am: { fingers:[[1,'B',1],[2,'D',2],[3,'A',2]], open:['e','G','E'], muted:[] },
  Em: { fingers:[[1,'A',2],[2,'D',2]], open:['e','B','G','E'], muted:[] },
  Dm: { fingers:[[1,'e',1],[2,'G',2],[3,'D',3],[1,'B',1]], open:[], muted:['A','E'] },
  Bm: { fingers:[[1,'e',2],[1,'B',2],[2,'A',2],[3,'D',3],[3,'G',4],[4,'e',4]], open:[], muted:['E'] },
};
```

### Chord Note Frequencies (right hand playback)

Used to map string → actual note for audio synthesis.

```javascript
const CHORD_NOTES = {
  C:  [{s:'A',f:3},{s:'D',f:2},{s:'G',f:0},{s:'B',f:1},{s:'e',f:0}],
  D:  [{s:'D',f:0},{s:'G',f:2},{s:'B',f:3},{s:'e',f:2}],
  E:  [{s:'E',f:0},{s:'A',f:2},{s:'D',f:2},{s:'G',f:1},{s:'B',f:0},{s:'e',f:0}],
  F:  [{s:'E',f:1},{s:'A',f:3},{s:'D',f:3},{s:'G',f:2},{s:'B',f:1},{s:'e',f:1}],
  G:  [{s:'E',f:3},{s:'A',f:2},{s:'D',f:0},{s:'G',f:0},{s:'B',f:0},{s:'e',f:3}],
  A:  [{s:'A',f:0},{s:'D',f:2},{s:'G',f:2},{s:'B',f:2},{s:'e',f:0}],
  Am: [{s:'A',f:0},{s:'D',f:2},{s:'G',f:2},{s:'B',f:1},{s:'e',f:0}],
  Em: [{s:'E',f:0},{s:'A',f:2},{s:'D',f:2},{s:'G',f:0},{s:'B',f:0},{s:'e',f:0}],
  Dm: [{s:'D',f:0},{s:'G',f:2},{s:'B',f:3},{s:'e',f:1}],
  Bm: [{s:'A',f:2},{s:'D',f:4},{s:'G',f:4},{s:'B',f:3},{s:'e',f:2}],
};
```

---

## Preset Fingerpicking Patterns

Each beat is an array of `{s: stringNumber, f: fingerLetter}` objects. Multiple objects in one beat = simultaneous pluck.

```javascript
const PRESETS = [
  { name: 'p-i-m-a',  beats: [ [{s:5,f:'p'}],[{s:2,f:'i'}],[{s:3,f:'m'}],[{s:1,f:'a'}] ] },
  { name: 'p-i-m-i',  beats: [ [{s:5,f:'p'}],[{s:2,f:'i'}],[{s:3,f:'m'}],[{s:2,f:'i'}] ] },
  { name: 'pi-m-a-m', beats: [ [{s:6,f:'p'},{s:2,f:'i'}],[{s:3,f:'m'}],[{s:1,f:'a'}],[{s:3,f:'m'}] ] },
  { name: 'Waltz',    beats: [ [{s:5,f:'p'}],[{s:2,f:'i'}],[{s:3,f:'m'}],[{s:5,f:'p'}],[{s:3,f:'m'}],[{s:2,f:'i'}] ] },
  { name: 'Arpegg.',  beats: [ [{s:6,f:'p'}],[{s:3,f:'i'}],[{s:2,f:'m'}],[{s:1,f:'a'}],[{s:2,f:'m'}],[{s:3,f:'i'}] ] },
  { name: 'pa-i-m-i', beats: [ [{s:6,f:'p'},{s:1,f:'a'}],[{s:3,f:'i'}],[{s:2,f:'m'}],[{s:3,f:'i'}] ] },
];
```

---

## String Reference

| String number | Note | Description |
|---|---|---|
| 6 | E | Low E (thickest) |
| 5 | A | |
| 4 | D | |
| 3 | G | |
| 2 | B | |
| 1 | e | High e (thinnest) |

```javascript
const STRING_NAMES = { 6:'E', 5:'A', 4:'D', 3:'G', 2:'B', 1:'e' };
const STRING_FREQS = { E:82.41, A:110, D:146.83, G:196, B:246.94, e:329.63 };
const FRET_MULT = Math.pow(2, 1/12); // semitone multiplier
// Note frequency = STRING_FREQS[stringName] * FRET_MULT^fretNumber
```

---

## Audio Engine

Uses the **Web Audio API** (`AudioContext`) — no external library needed.

```javascript
// Synthesized note (triangle wave, exponential decay)
function playNote(freq, duration, gain = 0.2) {
  const ctx = getAudioCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.connect(g); g.connect(ctx.destination);
  osc.type = 'triangle';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

// Metronome click (white noise burst)
function playClick(accent = false) {
  const ctx = getAudioCtx();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++)
    d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.01));
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf; src.connect(g); g.connect(ctx.destination);
  g.gain.value = accent ? 0.6 : 0.3;
  src.start();
}
```

Playback loop uses `setInterval` at `(60 / bpm) * 1000` ms per beat. Each tick:
1. Highlights the current beat slot in the UI
2. Highlights the current chord in the progression
3. Plays the beat notes (synth) or a click (metronome)
4. Advances beat counter; wraps to next chord when beat count completes the pattern

---

## Chord Diagram Rendering

Uses **HTML Canvas API** — no external library.

- Canvas size: 80×100px per diagram
- 6 strings (vertical lines), 4 frets (horizontal lines)
- Nut drawn as thick top line (1.5px)
- Finger dots: filled teal circle with white finger number inside
- Open strings: small open circle above nut
- Muted strings: × above nut

```javascript
// String layout
const strings = 6, frets = 4;
const left = 14, top = 18, right = W - 8, bottom = H - 12;
const stringWidth = (right - left) / (strings - 1);
const fretHeight = (bottom - top) / frets;
// Dot position: x = left + stringIndex * stringWidth
//               y = top + (fretNumber - 0.5) * fretHeight
```

---

## PDF Export

Triggered by: Export button → title prompt dialog → "Generate PDF" button.

Flow:
1. User clicks "Export as PDF"
2. Inline prompt appears asking for composition title (max 60 chars)
3. On confirm: `generatePDF(title)` is called
4. Function builds a full HTML document string containing:
   - Title and subtitle
   - Chord progression as styled pills
   - Chord diagrams as `<img>` tags (canvas converted to data URL via `canvas.toDataURL()`)
   - MelBay pattern table (string numbers row + finger letters row + count row)
   - p/i/m/a legend
   - Footer
5. Opens in new window via `window.open()`, calls `window.print()` on load
6. User selects "Save as PDF" in browser print dialog

> **Note:** The PDF export does not work inside the Claude artifact sandbox due to popup restrictions. It will work correctly in a real Next.js app running locally or on Vercel.

---

## Suggested Next.js Project Structure

```
guitar-composition-app/
├── app/
│   ├── layout.tsx          ← root layout, metadata
│   ├── page.tsx            ← main composition page
│   └── globals.css         ← Tailwind base styles
├── components/
│   ├── ChordPalette.tsx     ← chord selection grid
│   ├── ChordProgression.tsx ← selected chord pills with remove
│   ├── ChordDiagram.tsx     ← single canvas chord diagram
│   ├── ChordDiagramRow.tsx  ← row of unique chord diagrams
│   ├── PatternEditor.tsx    ← preset selector + beat display + beat editor
│   ├── BeatSlot.tsx         ← single beat column in pattern display
│   ├── StringFingerGrid.tsx ← the string × finger editor grid
│   ├── Transport.tsx        ← play/stop, synth/click toggle, BPM slider
│   └── ExportButton.tsx     ← export button + title prompt + PDF generator
├── hooks/
│   ├── useAudio.ts          ← Web Audio API, playNote, playClick, playback loop
│   └── useComposition.ts    ← state: progression, pattern, bpm, mode
├── lib/
│   ├── chordData.ts         ← CHORD_DATA, CHORD_NOTES constants
│   ├── patternPresets.ts    ← PRESETS array
│   ├── audioEngine.ts       ← frequency calculations, string/fret mappings
│   └── pdfExport.ts         ← generatePDF(), diagramToDataURL()
└── types/
    └── index.ts             ← Note, Beat, Pattern, Chord types
```

---

## Key TypeScript Types

```typescript
type Finger = 'p' | 'i' | 'm' | 'a';

type Note = {
  s: number;   // string number 1–6
  f: Finger;   // finger
};

type Beat = Note[];  // multiple notes = simultaneous pluck

type Pattern = Beat[];

type ChordName = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'Am' | 'Em' | 'Dm' | 'Bm';

type PlaybackMode = 'synth' | 'metro';

type CompositionState = {
  progression: ChordName[];
  pattern: Pattern;
  bpm: number;
  mode: PlaybackMode;
};
```

---

## Feature Backlog (Prioritized)

### Phase 2 — Near term
- [ ] Multi-section composition (Intro / Verse / Chorus / Outro)
- [ ] Save composition to localStorage so work survives page refresh
- [ ] Composition title shown in app header (not just on export)
- [ ] Expand chord library (7ths, sus2, sus4, add9, diminished, augmented)

### Phase 3 — Later
- [ ] Staff notation export using VexFlow
- [ ] Desktop packaging (Electron or Tauri)
- [ ] Import/export compositions as JSON files
- [ ] Tempo tap button alongside BPM slider

---

## Notes for Cursor Prompting

When continuing development in Cursor, provide this file as context and use prompts like:

> "Using the project context in GUITAR_APP_PROJECT_CONTEXT.md, scaffold the Next.js 15 project structure with TypeScript strict mode and Tailwind CSS v4. Create the types/index.ts and lib/chordData.ts files first using the exact data from the context file."

Then proceed component by component, starting with the stateless ones (ChordDiagram, BeatSlot) before wiring up state hooks.
