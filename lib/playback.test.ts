import { describe, expect, it } from "vitest";
import { fretToFrequency } from "@/lib/audioEngine";
import { CHORDS } from "@/lib/chordData";
import {
  isAccentSlot,
  isClickSlot,
  lowestSoundingString,
  needsSamplesBeforeStart,
  positionAt,
  resolveBeatNotes,
  slotDurationSeconds,
} from "@/lib/playback";
import type { ChordName, Section } from "@/types";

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

/** A section with `chords` chords, a pattern of `beats` rests, and `repeats`. */
function section(chords: ChordName[], beats: number, repeats = 1): Section {
  return { id: chords.join(""), name: "", progression: chords, pattern: Array.from({ length: beats }, () => []), repeats };
}
const at = (sectionIndex: number, chordIndex: number, beatIndex: number) => ({ sectionIndex, chordIndex, beatIndex });

describe("positionAt", () => {
  it("plays the whole pattern on each chord, then loops the progression", () => {
    const sections = [section(["C", "G"], 4)];
    expect(positionAt(0, sections)).toEqual(at(0, 0, 0));
    expect(positionAt(3, sections)).toEqual(at(0, 0, 3));
    expect(positionAt(4, sections)).toEqual(at(0, 1, 0));
    expect(positionAt(8, sections)).toEqual(at(0, 0, 0));
  });

  it("honours repeats, then moves to the next section, then loops", () => {
    // Verse: 2 chords x 4 beats x 2 repeats = 16 steps; Chorus: 1 chord x 6 beats = 6 steps
    const sections = [section(["C", "G"], 4, 2), section(["Am"], 6)];
    expect(positionAt(8, sections)).toEqual(at(0, 0, 0)); // second time through the verse
    expect(positionAt(15, sections)).toEqual(at(0, 1, 3)); // last verse step
    expect(positionAt(16, sections)).toEqual(at(1, 0, 0)); // chorus starts
    expect(positionAt(21, sections)).toEqual(at(1, 0, 5)); // last chorus step
    expect(positionAt(22, sections)).toEqual(at(0, 0, 0)); // loops to the verse
  });

  it("skips sections without chords", () => {
    const sections = [section([], 4), section(["E"], 4)];
    expect(positionAt(0, sections)).toEqual(at(1, 0, 0));
  });

  it("returns null when nothing has chords", () => {
    expect(positionAt(0, [section([], 4)])).toBeNull();
  });
});

describe("resolveBeatNotes", () => {
  it("plays the fretted note on each string", () => {
    const notes = resolveBeatNotes(CHORDS.C, [{ stringNumber: 5, finger: "p" }]);
    expect(notes).toEqual([{ stringNumber: 5, frequency: fretToFrequency(5, 3), midi: 48, finger: "p" }]); // C3
  });

  it("lowest sounding string is the root string", () => {
    expect(lowestSoundingString(CHORDS.C)).toBe(5);
    expect(lowestSoundingString(CHORDS.D)).toBe(4);
    expect(lowestSoundingString(CHORDS.E)).toBe(6);
  });

  it("moves the thumb from a muted string to the root", () => {
    // D mutes strings 6 and 5: p on 5 plays the open D string instead
    const notes = resolveBeatNotes(CHORDS.D, [{ stringNumber: 5, finger: "p" }]);
    expect(notes).toEqual([{ stringNumber: 4, frequency: fretToFrequency(4, 0), midi: 50, finger: "p" }]);
  });

  it("notes carry midi and finger", () => {
    expect(resolveBeatNotes(CHORDS.C, [{ stringNumber: 5, finger: "p" }, { stringNumber: 2, finger: "m" }])).toEqual([
      { stringNumber: 5, frequency: fretToFrequency(5, 3), midi: 48, finger: "p" },
      { stringNumber: 2, frequency: fretToFrequency(2, 1), midi: 60, finger: "m" },
    ]);
  });

  it("thumb moved to the root keeps finger p and the root's midi", () => {
    expect(resolveBeatNotes(CHORDS.D, [{ stringNumber: 6, finger: "p" }])[0]).toMatchObject({ stringNumber: 4, midi: 50, finger: "p" });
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

describe("needsSamplesBeforeStart", () => {
  it("only Guitar mode waits for recordings that aren't loaded yet", () => {
    expect(needsSamplesBeforeStart("synth", false)).toBe(true);
    expect(needsSamplesBeforeStart("synth", true)).toBe(false);
    expect(needsSamplesBeforeStart("metro", false)).toBe(false); // Click mode starts at once
  });
});
