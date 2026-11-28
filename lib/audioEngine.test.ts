import { describe, expect, it } from "vitest";
import {
  chordStringFrequency,
  fretToFrequency,
  midiToNoteName,
  stringNumberToIndex,
} from "@/lib/audioEngine";
import { CHORDS } from "@/lib/chordData";
import { countLabel } from "@/lib/counts";

describe("frequencies", () => {
  it("open strings match standard tuning", () => {
    expect(fretToFrequency(5, 0)).toBeCloseTo(110, 2); // A2
    expect(fretToFrequency(6, 0)).toBeCloseTo(82.41, 2); // E2
    expect(fretToFrequency(1, 0)).toBeCloseTo(329.63, 2); // E4
  });

  it("the 12th fret is one octave up", () => {
    expect(fretToFrequency(5, 12)).toBeCloseTo(220, 2);
  });

  it("chordStringFrequency follows the chord, null when muted", () => {
    expect(chordStringFrequency(CHORDS.C, 5)).toBeCloseTo(130.81, 2); // C3
    expect(chordStringFrequency(CHORDS.C, 6)).toBeNull();
  });

  it("string numbers map to tuple indexes (6 -> 0, 1 -> 5)", () => {
    expect(stringNumberToIndex(6)).toBe(0);
    expect(stringNumberToIndex(1)).toBe(5);
  });

  it("names MIDI notes", () => {
    expect(midiToNoteName(45)).toBe("A2");
    expect(midiToNoteName(60)).toBe("C4");
  });
});

describe("countLabel", () => {
  it("reads 1 + 2 + ...", () => {
    expect([0, 1, 2, 3, 4, 5].map(countLabel)).toEqual(["1", "+", "2", "+", "3", "+"]);
  });
});
