// Preset fingerpicking patterns. Each inner array is one count; several
// notes in the same count are plucked together.
//
// Classical convention: p plays the bass (strings 4-6), i plays string 3,
// m plays string 2, a plays string 1. The prototype had i and m swapped in the
// first four presets; they were corrected to follow this convention.

import type { Note, PatternPreset, RightHandFinger, StringNumber } from "@/types";

/** Shorthand so the tables below stay readable: n(5, "p") = string 5, thumb. */
function n(stringNumber: StringNumber, finger: RightHandFinger): Note {
  return { stringNumber, finger };
}

export const PATTERN_PRESETS: PatternPreset[] = [
  {
    name: "p-i-m-a",
    beats: [[n(5, "p")], [n(3, "i")], [n(2, "m")], [n(1, "a")]],
  },
  {
    name: "p-i-m-i",
    beats: [[n(5, "p")], [n(3, "i")], [n(2, "m")], [n(3, "i")]],
  },
  {
    name: "pi-m-a-m",
    beats: [[n(6, "p"), n(3, "i")], [n(2, "m")], [n(1, "a")], [n(2, "m")]],
  },
  {
    name: "Waltz",
    beats: [
      [n(5, "p")],
      [n(3, "i")],
      [n(2, "m")],
      [n(5, "p")],
      [n(2, "m")],
      [n(3, "i")],
    ],
  },
  {
    name: "Arpeggio",
    beats: [
      [n(6, "p")],
      [n(3, "i")],
      [n(2, "m")],
      [n(1, "a")],
      [n(2, "m")],
      [n(3, "i")],
    ],
  },
  {
    name: "pa-i-m-i",
    beats: [[n(6, "p"), n(1, "a")], [n(3, "i")], [n(2, "m")], [n(3, "i")]],
  },
];
