// Pure playback rules: timing, position in the loop, and which notes a beat
// actually sounds on a given chord. No Web Audio here (see lib/synth.ts).

import { chordStringFrequency, fretToMidi, stringNumberToIndex } from "@/lib/audioEngine";
import type { Beat, ChordShape, PlaybackMode, RightHandFinger, Section, StringNumber } from "@/types";

/**
 * Seconds per pattern slot. Slots are eighth notes (counted 1 + 2 +),
 * and BPM counts the numbered beats, so one slot is half a beat.
 */
export function slotDurationSeconds(bpm: number): number {
  return 60 / bpm / 2;
}

/** Where a running step counter is in the loop. */
export type PlaybackPosition = {
  sectionIndex: number; // index into composition.sections
  chordIndex: number; // index into that section's progression
  beatIndex: number; // index into that section's pattern
};

/** Steps (pattern slots) one section takes, including its repeats. */
export function stepsInSection(section: Section): number {
  return section.repeats * section.progression.length * section.pattern.length;
}

/**
 * Maps a step counter to a position in the piece. Within a section, each
 * chord lasts one full pass of its pattern; the progression plays `repeats`
 * times; then the next section starts. After the last section it loops.
 * Sections without chords take no time (skipped).
 * Returns null when no section has anything to play.
 */
export function positionAt(step: number, sections: Section[]): PlaybackPosition | null {
  const loopLength = sections.reduce((sum, s) => sum + stepsInSection(s), 0);
  if (loopLength === 0) return null;

  let remaining = step % loopLength;
  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
    const section = sections[sectionIndex];
    const length = stepsInSection(section);
    if (remaining < length) {
      const patternLength = section.pattern.length;
      const bar = Math.floor(remaining / patternLength); // which chord pass, across repeats
      return {
        sectionIndex,
        chordIndex: bar % section.progression.length,
        beatIndex: remaining % patternLength,
      };
    }
    remaining -= length;
  }
  return null; // unreachable: remaining < loopLength
}

/**
 * Whether Play must wait for the guitar recordings. Only Guitar mode needs
 * them; Click mode starts at once and the recordings load in the background.
 */
export function needsSamplesBeforeStart(mode: PlaybackMode, samplesReady: boolean): boolean {
  return mode === "synth" && !samplesReady;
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

/**
 * One note to sound. `midi` picks the guitar recording, `frequency` drives
 * the fallback tone, `finger` sets the dynamics (lib/expression.ts).
 */
export type SoundingNote = {
  stringNumber: StringNumber;
  frequency: number;
  midi: number;
  finger: RightHandFinger; // stays "p" when the thumb moved to the root
};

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
    result.push({
      stringNumber,
      frequency: chordStringFrequency(chord, stringNumber)!,
      midi: fretToMidi(stringNumber, chord.frets[stringNumberToIndex(stringNumber)]!),
      finger: note.finger,
    });
  }
  return result;
}
