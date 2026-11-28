import { describe, expect, it } from "vitest";
import {
  addBeat,
  clearBeat,
  fingerOnString,
  MAX_BEATS,
  patternsEqual,
  removeBeatAt,
  toggleNote,
} from "@/lib/patternEditing";
import { PATTERN_PRESETS } from "@/lib/patternPresets";
import type { Pattern } from "@/types";

const pima: Pattern = PATTERN_PRESETS[0].beats; // p5 i3 m2 a1

describe("toggleNote", () => {
  it("adds a note to an empty beat", () => {
    const result = toggleNote([[]], 0, 3, "i");
    expect(result).toEqual([[{ stringNumber: 3, finger: "i" }]]);
  });

  it("removes the note when the same cell is clicked again", () => {
    const once = toggleNote([[]], 0, 3, "i");
    expect(toggleNote(once, 0, 3, "i")).toEqual([[]]);
  });

  it("replaces the finger on a string (one finger per string)", () => {
    const result = toggleNote([[{ stringNumber: 3, finger: "i" }]], 0, 3, "m");
    expect(result[0]).toEqual([{ stringNumber: 3, finger: "m" }]);
  });

  it("moves a finger off its old string (one string per finger)", () => {
    const result = toggleNote([[{ stringNumber: 3, finger: "i" }]], 0, 2, "i");
    expect(result[0]).toEqual([{ stringNumber: 2, finger: "i" }]);
  });

  it("allows simultaneous notes, kept bass-first", () => {
    const result = toggleNote([[{ stringNumber: 1, finger: "a" }]], 0, 6, "p");
    expect(result[0]).toEqual([
      { stringNumber: 6, finger: "p" },
      { stringNumber: 1, finger: "a" },
    ]);
  });

  it("does not modify the input and reuses untouched beats", () => {
    const copy = structuredClone(pima);
    const result = toggleNote(pima, 1, 4, "p");
    expect(pima).toEqual(copy);
    expect(result[0]).toBe(pima[0]); // same object, not a copy
  });
});

describe("beat add / remove / clear", () => {
  it("adds an empty beat at the end, up to MAX_BEATS", () => {
    expect(addBeat(pima)).toHaveLength(5);
    expect(addBeat(pima)[4]).toEqual([]);
    const full: Pattern = Array.from({ length: MAX_BEATS }, () => []);
    expect(addBeat(full)).toBe(full);
  });

  it("removes a beat but never the last one", () => {
    expect(removeBeatAt(pima, 0)[0]).toEqual(pima[1]);
    const single: Pattern = [[]];
    expect(removeBeatAt(single, 0)).toBe(single);
  });

  it("clears one beat to a rest", () => {
    expect(clearBeat(pima, 2)[2]).toEqual([]);
    expect(clearBeat(pima, 2)[1]).toBe(pima[1]);
  });
});

describe("helpers", () => {
  it("fingerOnString finds the finger or null", () => {
    expect(fingerOnString(pima[0], 5)).toBe("p");
    expect(fingerOnString(pima[0], 4)).toBeNull();
  });

  it("patternsEqual ignores note order within a beat", () => {
    const a: Pattern = [[{ stringNumber: 6, finger: "p" }, { stringNumber: 1, finger: "a" }]];
    const b: Pattern = [[{ stringNumber: 1, finger: "a" }, { stringNumber: 6, finger: "p" }]];
    expect(patternsEqual(a, b)).toBe(true);
    expect(patternsEqual(pima, PATTERN_PRESETS[1].beats)).toBe(false);
  });
});
