// Pure playback rules: timing, position in the loop, and which notes a beat
// actually sounds on a given chord. No Web Audio here (see lib/synth.ts).

import { chordStringFrequency, stringNumberToIndex } from "@/lib/audioEngine";
import type { Beat, ChordShape, StringNumber } from "@/types";

/**
 * Seconds per pattern slot. Slots are eighth notes (counted 1 + 2 +),
 * and BPM counts the numbered beats, so one slot is half a beat.
 */
export function slotDurationSeconds(bpm: number): number {
  return 60 / bpm / 2;
}

/** Where a running step counter is in the loop. */
export type PlaybackPosition = {
  chordIndex: number; // index into the progression
  beatIndex: number; // index into the pattern
};

/**
 * Each chord lasts one full pass of the pattern, then the next chord starts;
 * the progression loops forever.
 */
export function positionAt(step: number, patternLength: number, progressionLength: number): PlaybackPosition {
  return {
    beatIndex: step % patternLength,
    chordIndex: Math.floor(step / patternLength) % progressionLength,
  };
}

/** Metronome clicks on the numbered counts (slots 0, 2, 4 ...). */
export function isClickSlot(beatIndex: number): boolean {
  return beatIndex % 2 === 0;
}

/** Accent on count 1 of each chord. */
export function isAccentSlot(beatIndex: number): boolean {
  return beatIndex === 0;
}

/** Lowest-pitched string that sounds in this chord (its root for our library). */
export function lowestSoundingString(chord: ChordShape): StringNumber {
  for (let stringNumber = 6; stringNumber >= 1; stringNumber--) {
    if (chord.frets[stringNumberToIndex(stringNumber as StringNumber)] !== null) {
      return stringNumber as StringNumber;
    }
  }
  throw new Error(`Chord ${chord.name} has no sounding strings`);
}

export type SoundingNote = { stringNumber: StringNumber; frequency: number };

/**
 * The notes a beat sounds on a chord.
 * - Thumb (p) on a muted string moves to the chord's lowest sounding string.
 * - i/m/a on a muted string are skipped.
 * - A string is never sounded twice in one beat.
 */
export function resolveBeatNotes(chord: ChordShape, beat: Beat): SoundingNote[] {
  const result: SoundingNote[] = [];
  for (const note of beat) {
    let stringNumber = note.stringNumber;
    if (chordStringFrequency(chord, stringNumber) === null) {
      if (note.finger !== "p") continue;
      stringNumber = lowestSoundingString(chord);
    }
    if (result.some((n) => n.stringNumber === stringNumber)) continue;
    result.push({ stringNumber, frequency: chordStringFrequency(chord, stringNumber)! });
  }
  return result;
}
