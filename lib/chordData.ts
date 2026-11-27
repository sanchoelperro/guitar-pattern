// Chord library: the single source of truth for every chord.
// The diagram (dots, barres, ○/×) and the audio (note frequencies) are both
// derived from `frets` + `fingers`, so a voicing can never disagree with
// itself.
//
// Order of both arrays: LOW E -> HIGH e  (index 0 = string 6, index 5 = string 1)
//   frets:   null = muted (×), 0 = open (○), 1+ = fretted
//   fingers: left-hand finger 1-4, null for open/muted strings
// The same finger on several strings at the same fret = a barre.
//
// Voicings verified 2026-11-27 against (prototype errors fixed, see git history):
//   Classical Guitar Shed  https://classicalguitarshed.com/chords/
//     C  https://www.classicalguitarshed.com/how-to-play-c-major-chord/
//     D, Dm  https://classicalguitarshed.com/d-chord-guitar/
//     E  https://classicalguitarshed.com/e-chord-guitar/
//     F (small F)  https://classicalguitarshed.com/f-chord-guitar/
//   Guitar World
//     G 3-2-4  https://www.guitarworld.com/lessons/chords/two-essential-g-chord-shapes
//     A 1-2-3  https://guitarworld.com/lessons/how-to-play-the-a-chord
//   Tabs4Acoustic
//     A   https://www.tabs4acoustic.com/en/AMaj-guitar-chord,2.html
//     Am  https://tabs4acoustic.com/en/Am-guitar-chord,448.html
//     Bm  https://www.tabs4acoustic.com/en/Bm-guitar-chord,566.html
//   Em 1-2: https://www.ubisoft.com/en-us/game/rocksmith/plus/news-updates/2WYcBLWtT4W2IxuowmLFCw/the-best-beginner-guitar-chords-to-start-with
// Every voicing was also checked to contain only chord tones, all three
// triad tones, and the root as the lowest sounding note.
//
// Do not change a voicing without citing a source.

import type { ChordName, ChordShape } from "@/types";

/** Readability alias for a muted string in the tables below. */
const x = null;

export const CHORDS: Record<ChordName, ChordShape> = {
  //                   E   A   D   G   B   e
  C:  { name: "C",  frets: [x, 3, 2, 0, 1, 0], fingers: [x, 3, 2, x, 1, x] },
  D:  { name: "D",  frets: [x, x, 0, 2, 3, 2], fingers: [x, x, x, 1, 3, 2] },
  E:  { name: "E",  frets: [0, 2, 2, 1, 0, 0], fingers: [x, 2, 3, 1, x, x] },
  // Small F (classical): finger 1 makes a mini-barre on B and e at fret 1.
  F:  { name: "F",  frets: [x, x, 3, 2, 1, 1], fingers: [x, x, 3, 2, 1, 1] },
  // "3-2-4" fingering; moves easily to and from C.
  G:  { name: "G",  frets: [3, 2, 0, 0, 0, 3], fingers: [3, 2, x, x, x, 4] },
  A:  { name: "A",  frets: [x, 0, 2, 2, 2, 0], fingers: [x, x, 1, 2, 3, x] },
  Am: { name: "Am", frets: [x, 0, 2, 2, 1, 0], fingers: [x, x, 2, 3, 1, x] },
  Em: { name: "Em", frets: [0, 2, 2, 0, 0, 0], fingers: [x, 1, 2, x, x, x] },
  Dm: { name: "Dm", frets: [x, x, 0, 2, 3, 1], fingers: [x, x, x, 2, 3, 1] },
  // Barre chord: finger 1 across fret 2 from the A string to high e.
  Bm: { name: "Bm", frets: [x, 2, 4, 4, 3, 2], fingers: [x, 1, 3, 4, 2, 1] },
};

/** Palette order: majors first, then minors (matches the spec). */
export const CHORD_NAMES: ChordName[] = ["C", "D", "E", "F", "G", "A", "Am", "Em", "Dm", "Bm"];
