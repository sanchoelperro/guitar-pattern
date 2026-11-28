// Shared types for the whole app.
// A TypeScript union like 'p' | 'i' | 'm' | 'a' behaves like a small C# enum
// whose values are the strings themselves.

// ---------------------------------------------------------------------------
// Strings
// ---------------------------------------------------------------------------

/**
 * Guitar string number in MelBay / classical notation:
 * 6 = low E (thickest) ... 1 = high e (thinnest).
 */
export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6;

// ---------------------------------------------------------------------------
// Left hand: chord shapes
// ---------------------------------------------------------------------------

/** Left-hand finger: 1 = index, 2 = middle, 3 = ring, 4 = little. */
export type LeftHandFinger = 1 | 2 | 3 | 4;

/**
 * Fret per string, ordered LOW E -> HIGH e (array index 0 = string 6).
 * null = muted (not played), 0 = open string, 1+ = fretted.
 */
export type FretTuple = [
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
];

/**
 * Left-hand finger per string, same order as FretTuple.
 * null for open or muted strings. A finger that appears on several strings
 * at the same fret is a barre (e.g. finger 1 across fret 1 in F major).
 */
export type FingerTuple = [
  LeftHandFinger | null,
  LeftHandFinger | null,
  LeftHandFinger | null,
  LeftHandFinger | null,
  LeftHandFinger | null,
  LeftHandFinger | null,
];

/** Chords available in the palette. Extend this union as the library grows. */
export type ChordName =
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "A"
  | "Am"
  | "Em"
  | "Dm"
  | "Bm";

/**
 * One chord voicing: the single source of truth for both the diagram and
 * the audio. Everything else (dots, barres, ○/×, note frequencies) is
 * derived from these two arrays.
 */
export type ChordShape = {
  name: ChordName;
  frets: FretTuple;
  fingers: FingerTuple;
};

// ---------------------------------------------------------------------------
// Right hand: fingerpicking patterns
// ---------------------------------------------------------------------------

/** Right-hand finger (pima): p = thumb, i = index, m = middle, a = ring. */
export type RightHandFinger = "p" | "i" | "m" | "a";

/** One pluck: which string, plucked by which right-hand finger. */
export type Note = {
  stringNumber: StringNumber;
  finger: RightHandFinger;
};

/** One count (1, +, 2, +, ...). Several notes = plucked simultaneously. */
export type Beat = Note[];

/** A full pattern: one Beat per count. */
export type Pattern = Beat[];

/** A named, ready-made pattern for the preset buttons. */
export type PatternPreset = {
  name: string;
  beats: Pattern;
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** 'synth' = play the notes, 'metro' = metronome click only. */
export type PlaybackMode = "synth" | "metro";

/** A named part of the piece (Intro, Verse ...) with its own chords and pattern. */
export type Section = {
  /** Stable identity for React keys and selection; never shown. */
  id: string;
  name: string;
  progression: ChordName[];
  pattern: Pattern;
  /** How many times the progression plays before the next section (1+). */
  repeats: number;
};

/** The whole piece. Tempo and playback mode are shared by all sections. */
export type CompositionState = {
  sections: Section[];
  bpm: number;
  mode: PlaybackMode;
};
