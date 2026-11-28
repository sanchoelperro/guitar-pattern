import { describe, expect, it } from "vitest";
import { BPM_MAX, DEFAULT_COMPOSITION, MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import { PATTERN_PRESETS } from "@/lib/patternPresets";
import { parseSavedComposition, SAVE_VERSION, serializeComposition } from "@/lib/storage";
import type { CompositionState } from "@/types";

/** Builds saved JSON data with some composition fields overridden. */
function saved(composition: Record<string, unknown>, version: number = SAVE_VERSION) {
  return { version, composition: { ...DEFAULT_COMPOSITION, ...composition } };
}

describe("round trip", () => {
  it("restores exactly what was saved", () => {
    const state: CompositionState = {
      progression: ["Em", "C", "G", "D"],
      pattern: PATTERN_PRESETS[3].beats,
      bpm: 104,
      mode: "metro",
    };
    expect(parseSavedComposition(JSON.parse(serializeComposition(state)))).toEqual(state);
  });
});

describe("rejects data that isn't a saved composition", () => {
  it.each([null, 42, "text", [], {}, { version: SAVE_VERSION }])("%j", (data) => {
    expect(parseSavedComposition(data)).toBeNull();
  });

  it("unknown version", () => {
    expect(parseSavedComposition(saved({}, SAVE_VERSION + 1))).toBeNull();
  });
});

describe("repairs bad fields", () => {
  it("drops unknown chords and caps the length", () => {
    const result = parseSavedComposition(saved({ progression: ["C", "H", 7, "Am"] }));
    expect(result?.progression).toEqual(["C", "Am"]);
    const long = parseSavedComposition(saved({ progression: Array(40).fill("G") }));
    expect(long?.progression).toHaveLength(MAX_PROGRESSION_LENGTH);
  });

  it("does not accept inherited property names as chords", () => {
    expect(parseSavedComposition(saved({ progression: ["toString", "C"] }))?.progression).toEqual(["C"]);
  });

  it("clamps BPM and defaults a missing one", () => {
    expect(parseSavedComposition(saved({ bpm: 999 }))?.bpm).toBe(BPM_MAX);
    expect(parseSavedComposition(saved({ bpm: "fast" }))?.bpm).toBe(DEFAULT_COMPOSITION.bpm);
  });

  it("defaults an unknown mode", () => {
    expect(parseSavedComposition(saved({ mode: "loud" }))?.mode).toBe(DEFAULT_COMPOSITION.mode);
  });

  it("falls back to the default pattern when unusable", () => {
    for (const pattern of [undefined, [], "x", [1, 2]]) {
      expect(parseSavedComposition(saved({ pattern }))?.pattern).toEqual(DEFAULT_COMPOSITION.pattern);
    }
  });

  it("drops invalid notes and duplicate strings/fingers within a beat", () => {
    const pattern = [
      [
        { stringNumber: 1, finger: "a" },
        { stringNumber: 9, finger: "i" }, // no such string
        { stringNumber: 2, finger: "x" }, // no such finger
        { stringNumber: 1, finger: "m" }, // string 1 already used
        { stringNumber: 6, finger: "p" },
      ],
    ];
    expect(parseSavedComposition(saved({ pattern }))?.pattern).toEqual([
      [
        { stringNumber: 6, finger: "p" },
        { stringNumber: 1, finger: "a" },
      ],
    ]);
  });
});
