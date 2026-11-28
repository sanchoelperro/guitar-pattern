import { describe, expect, it } from "vitest";
import { CHORDS } from "@/lib/chordData";
import { noteGain, noteOffsets, stringsToDamp } from "@/lib/expression";
import type { SoundingNote } from "@/lib/playback";
import type { StringNumber } from "@/types";

const zero = () => 0;
const half = () => 0.5;
const one = () => 1;

describe("noteGain", () => {
  it("p is stronger than i/m/a", () => {
    expect(noteGain("p", half)).toBeCloseTo(1.0);
    expect(noteGain("i", half)).toBeCloseTo(0.75);
    expect(noteGain("p", zero)).toBeCloseTo(0.92);
    expect(noteGain("p", one)).toBeCloseTo(1.08);
  });
});

const n = (stringNumber: StringNumber): SoundingNote => ({ stringNumber, frequency: 0, midi: 0, finger: "i" });

describe("noteOffsets", () => {
  it("spreads a beat low to high", () => {
    expect(noteOffsets([n(1), n(6)], zero)).toEqual([0.008, 0]);
    expect(noteOffsets([n(3), n(2), n(1)], zero).map((x) => +x.toFixed(4))).toEqual([0, 0.008, 0.016]);
    expect(noteOffsets([n(4)], one)).toEqual([0.002]);
    expect(noteOffsets([], zero)).toEqual([]);
  });
});

describe("stringsToDamp", () => {
  it("damps strings whose fret changes", () => {
    expect(stringsToDamp(null, CHORDS.C)).toEqual([]);
    expect(stringsToDamp(CHORDS.C, CHORDS.C)).toEqual([]);
    expect(stringsToDamp(CHORDS.C, CHORDS.G)).toEqual([6, 5, 4, 2, 1]);
    expect(stringsToDamp(CHORDS.Am, CHORDS.E)).toEqual([6, 5, 3, 2]);
    expect(stringsToDamp(CHORDS.C, CHORDS.D)).toEqual([5, 4, 3, 2, 1]); // string 5 becomes muted
  });
});
