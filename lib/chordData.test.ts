// Guards the chord library: if someone edits a voicing by mistake,
// these musical checks fail.

import { describe, expect, it } from "vitest";
import { fretToMidi } from "@/lib/audioEngine";
import { CHORD_NAMES, CHORDS } from "@/lib/chordData";
import type { ChordName, StringNumber } from "@/types";

const PITCH_CLASSES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Expected chord tones; the first is the root. */
const CHORD_TONES: Record<ChordName, string[]> = {
  C: ["C", "E", "G"],
  D: ["D", "F#", "A"],
  E: ["E", "G#", "B"],
  F: ["F", "A", "C"],
  G: ["G", "B", "D"],
  A: ["A", "C#", "E"],
  Am: ["A", "C", "E"],
  Em: ["E", "G", "B"],
  Dm: ["D", "F", "A"],
  Bm: ["B", "D", "F#"],
};

/** Note names of the strings that sound, low E -> high e. */
function soundingNotes(name: ChordName): string[] {
  const notes: string[] = [];
  CHORDS[name].frets.forEach((fret, index) => {
    if (fret === null) return;
    const stringNumber = (6 - index) as StringNumber;
    notes.push(PITCH_CLASSES[fretToMidi(stringNumber, fret) % 12]);
  });
  return notes;
}

describe.each(CHORD_NAMES)("chord %s", (name) => {
  const chord = CHORDS[name];
  const tones = CHORD_TONES[name];

  it("has a matching name", () => {
    expect(chord.name).toBe(name);
  });

  it("has a finger on every fretted string and none on open/muted strings", () => {
    chord.frets.forEach((fret, i) => {
      const finger = chord.fingers[i];
      if (fret === null || fret === 0) expect(finger).toBeNull();
      else expect(finger).not.toBeNull();
    });
  });

  it("sounds only chord tones, includes all of them, root in the bass", () => {
    const notes = soundingNotes(name);
    for (const note of notes) expect(tones).toContain(note);
    for (const tone of tones) expect(notes).toContain(tone);
    expect(notes[0]).toBe(tones[0]);
  });
});
