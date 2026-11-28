import { describe, expect, it } from "vitest";
import { fretToFrequency } from "@/lib/audioEngine";
import { CHORDS } from "@/lib/chordData";
import {
  isAccentSlot,
  isClickSlot,
  lowestSoundingString,
  positionAt,
  resolveBeatNotes,
  slotDurationSeconds,
} from "@/lib/playback";

describe("timing", () => {
  it("a slot is an eighth note: half a beat", () => {
    expect(slotDurationSeconds(60)).toBe(0.5);
    expect(slotDurationSeconds(120)).toBe(0.25);
  });

  it("clicks on numbered counts, accent on count 1", () => {
    expect([0, 1, 2, 3].map(isClickSlot)).toEqual([true, false, true, false]);
    expect([0, 2].map(isAccentSlot)).toEqual([true, false]);
  });
});

describe("positionAt", () => {
  it("plays the whole pattern on each chord, then loops the progression", () => {
    // 4-slot pattern, 2 chords
    expect(positionAt(0, 4, 2)).toEqual({ chordIndex: 0, beatIndex: 0 });
    expect(positionAt(3, 4, 2)).toEqual({ chordIndex: 0, beatIndex: 3 });
    expect(positionAt(4, 4, 2)).toEqual({ chordIndex: 1, beatIndex: 0 });
    expect(positionAt(8, 4, 2)).toEqual({ chordIndex: 0, beatIndex: 0 });
  });
});

describe("resolveBeatNotes", () => {
  it("plays the fretted note on each string", () => {
    const notes = resolveBeatNotes(CHORDS.C, [{ stringNumber: 5, finger: "p" }]);
    expect(notes).toEqual([{ stringNumber: 5, frequency: fretToFrequency(5, 3) }]); // C3
  });

  it("lowest sounding string is the root string", () => {
    expect(lowestSoundingString(CHORDS.C)).toBe(5);
    expect(lowestSoundingString(CHORDS.D)).toBe(4);
    expect(lowestSoundingString(CHORDS.E)).toBe(6);
  });

  it("moves the thumb from a muted string to the root", () => {
    // D mutes strings 6 and 5: p on 5 plays the open D string instead
    const notes = resolveBeatNotes(CHORDS.D, [{ stringNumber: 5, finger: "p" }]);
    expect(notes).toEqual([{ stringNumber: 4, frequency: fretToFrequency(4, 0) }]);
  });

  it("skips i/m/a on a muted string", () => {
    expect(resolveBeatNotes(CHORDS.D, [{ stringNumber: 6, finger: "i" }])).toEqual([]);
  });

  it("never sounds the same string twice in a beat", () => {
    // p on 6 moves to string 4 on D, where i is already playing
    const notes = resolveBeatNotes(CHORDS.D, [
      { stringNumber: 4, finger: "i" },
      { stringNumber: 6, finger: "p" },
    ]);
    expect(notes.map((n) => n.stringNumber)).toEqual([4]);
  });
});
