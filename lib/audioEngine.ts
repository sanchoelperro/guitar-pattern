// Pure frequency math: no Web Audio, no React. Playback is added in Phase 5.
// Every function here is deterministic, so the results can be checked by hand.

import type { ChordShape, StringNumber } from "@/types";

/** Concert pitch reference: A4 = 440 Hz. */
const A4_FREQUENCY = 440;
const A4_MIDI = 69;

/**
 * MIDI note number of each open string in standard tuning.
 * E2=40, A2=45, D3=50, G3=55, B3=59, E4=64.
 * (Classical guitar notation is written an octave higher, but these are the
 * pitches that actually sound.)
 */
const OPEN_STRING_MIDI: Record<StringNumber, number> = {
  6: 40, // low E
  5: 45, // A
  4: 50, // D
  3: 55, // G
  2: 59, // B
  1: 64, // high e
};

/** Equal temperament: each semitone multiplies frequency by 2^(1/12). */
export function midiToFrequency(midi: number): number {
  return A4_FREQUENCY * Math.pow(2, (midi - A4_MIDI) / 12);
}

/** MIDI note number for a string fretted at `fret` (0 = open). */
export function fretToMidi(stringNumber: StringNumber, fret: number): number {
  return OPEN_STRING_MIDI[stringNumber] + fret;
}

/** Frequency in Hz for a string fretted at `fret` (0 = open). */
export function fretToFrequency(stringNumber: StringNumber, fret: number): number {
  return midiToFrequency(fretToMidi(stringNumber, fret));
}

/**
 * Converts a string number (6..1) to its index in FretTuple / FingerTuple
 * (0..5). The tuples run low E -> high e, so string 6 is index 0.
 */
export function stringNumberToIndex(stringNumber: StringNumber): number {
  return 6 - stringNumber;
}

/**
 * Frequency that `stringNumber` sounds while `chord` is held,
 * or null if that string is muted in this voicing.
 */
export function chordStringFrequency(
  chord: ChordShape,
  stringNumber: StringNumber,
): number | null {
  const fret = chord.frets[stringNumberToIndex(stringNumber)];
  if (fret === null) return null;
  return fretToFrequency(stringNumber, fret);
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Human-readable name for a MIDI note, e.g. 45 -> "A2". Handy for debugging. */
export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[midi % 12]}${octave}`;
}
