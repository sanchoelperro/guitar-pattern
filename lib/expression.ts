// How a guitarist's hands shape the notes: right-hand dynamics, the small
// spread between notes plucked "together", and left-hand damping on chord
// changes. Pure functions; `random` is passed in so tests are deterministic
// (playback passes Math.random).
//
// The numbers below were chosen by ear; tune them here.

import { stringNumberToIndex } from "@/lib/audioEngine";
import type { SoundingNote } from "@/lib/playback";
import type { ChordShape, RightHandFinger, StringNumber } from "@/types";

/** The thumb plays the bass, so it sounds a little stronger than i/m/a. */
export const THUMB_GAIN = 1.0;
export const FINGER_GAIN = 0.75;
/** Each note varies by up to ±8 % so repeats don't sound machine-made. */
export const GAIN_VARIATION = 0.08;
/** Fingers never land at exactly the same instant: 8 ms per string, low to high. */
export const STRUM_STEP_SECONDS = 0.008;
/** Plus up to 2 ms of random jitter per note. */
export const STRUM_JITTER_SECONDS = 0.002;

/** Relative loudness (around 1.0) of one pluck. */
export function noteGain(finger: RightHandFinger, random: () => number): number {
  const base = finger === "p" ? THUMB_GAIN : FINGER_GAIN;
  return base * (1 + (random() * 2 - 1) * GAIN_VARIATION);
}

/**
 * Start delay in seconds for each note of one beat, in the same order as
 * `notes`. The lowest string (highest string number) plays first.
 */
export function noteOffsets(notes: SoundingNote[], random: () => number): number[] {
  return notes.map((note) => {
    const lowerNotes = notes.filter((other) => other.stringNumber > note.stringNumber).length;
    return lowerNotes * STRUM_STEP_SECONDS + random() * STRUM_JITTER_SECONDS;
  });
}

/**
 * Strings to silence when the chord changes: wherever the left hand moves
 * (a different fret, or a string that becomes muted or unmuted), the string
 * that was ringing stops. Ordered 6 -> 1. No previous chord: nothing to damp.
 */
export function stringsToDamp(prev: ChordShape | null, next: ChordShape): StringNumber[] {
  if (prev === null) return [];
  const result: StringNumber[] = [];
  for (let stringNumber = 6; stringNumber >= 1; stringNumber--) {
    const index = stringNumberToIndex(stringNumber as StringNumber);
    if (prev.frets[index] !== next.frets[index]) result.push(stringNumber as StringNumber);
  }
  return result;
}
