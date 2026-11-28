import { describe, expect, it } from "vitest";
import { BPM_MAX, DEFAULT_COMPOSITION, MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import { PATTERN_PRESETS } from "@/lib/patternPresets";
import { MAX_REPEATS, MAX_SECTIONS } from "@/lib/sections";
import { parseSavedComposition, SAVE_VERSION, serializeComposition } from "@/lib/storage";
import type { CompositionState } from "@/types";

const MAIN = DEFAULT_COMPOSITION.sections[0];

/** v2 saved data with one section whose fields are overridden. */
function savedSection(fields: Record<string, unknown>) {
  return {
    version: SAVE_VERSION,
    composition: { ...DEFAULT_COMPOSITION, sections: [{ ...MAIN, ...fields }] },
  };
}
/** The single section that parsing produced. */
const firstSection = (data: unknown) => parseSavedComposition(data)?.sections[0];

describe("round trip", () => {
  it("restores exactly what was saved", () => {
    const state: CompositionState = {
      sections: [
        { id: "v", name: "Verse", progression: ["Em", "C", "G", "D"], pattern: PATTERN_PRESETS[3].beats, repeats: 2 },
        { id: "c", name: "Chorus", progression: ["C", "G"], pattern: PATTERN_PRESETS[0].beats, repeats: 1 },
      ],
      bpm: 104,
      mode: "metro",
    };
    expect(parseSavedComposition(JSON.parse(serializeComposition(state)))).toEqual(state);
  });
});

describe("upgrades version 1 saves", () => {
  it("turns the old single progression into one section named Main", () => {
    const v1 = {
      version: 1,
      composition: { progression: ["Am", "E"], pattern: PATTERN_PRESETS[4].beats, bpm: 66, mode: "metro" },
    };
    const result = parseSavedComposition(v1);
    expect(result?.bpm).toBe(66);
    expect(result?.mode).toBe("metro");
    expect(result?.sections).toHaveLength(1);
    expect(result?.sections[0]).toMatchObject({
      name: "Main",
      progression: ["Am", "E"],
      pattern: PATTERN_PRESETS[4].beats,
      repeats: 1,
    });
    expect(result?.sections[0].id).toBeTruthy();
  });
});

describe("rejects data that isn't a saved composition", () => {
  it.each([null, 42, "text", [], {}, { version: SAVE_VERSION }])("%j", (data) => {
    expect(parseSavedComposition(data)).toBeNull();
  });

  it("unknown version", () => {
    expect(parseSavedComposition({ ...savedSection({}), version: 99 })).toBeNull();
  });
});

describe("repairs bad top-level fields", () => {
  it("clamps BPM, defaults a missing one and an unknown mode", () => {
    const base = savedSection({});
    expect(parseSavedComposition({ ...base, composition: { ...base.composition, bpm: 999 } })?.bpm).toBe(BPM_MAX);
    expect(parseSavedComposition({ ...base, composition: { ...base.composition, bpm: "x" } })?.bpm).toBe(80);
    expect(parseSavedComposition({ ...base, composition: { ...base.composition, mode: "loud" } })?.mode).toBe(
      "synth",
    );
  });

  it("falls back to the default sections when the list is missing or empty", () => {
    for (const sections of [undefined, [], "x", [1, null]]) {
      const data = { version: SAVE_VERSION, composition: { ...DEFAULT_COMPOSITION, sections } };
      expect(parseSavedComposition(data)?.sections).toEqual(DEFAULT_COMPOSITION.sections);
    }
  });

  it("caps the number of sections", () => {
    const sections = Array.from({ length: 30 }, (_, i) => ({ ...MAIN, id: `s${i}` }));
    const data = { version: SAVE_VERSION, composition: { ...DEFAULT_COMPOSITION, sections } };
    expect(parseSavedComposition(data)?.sections).toHaveLength(MAX_SECTIONS);
  });

  it("makes duplicate or missing section ids unique", () => {
    const sections = [{ ...MAIN, id: "same" }, { ...MAIN, id: "same" }, { ...MAIN, id: undefined }];
    const data = { version: SAVE_VERSION, composition: { ...DEFAULT_COMPOSITION, sections } };
    const parsedIds = parseSavedComposition(data)!.sections.map((s) => s.id);
    expect(new Set(parsedIds).size).toBe(3);
    expect(parsedIds[0]).toBe("same");
  });
});

describe("repairs bad section fields", () => {
  it("drops unknown chords (including inherited names) and caps the length", () => {
    expect(firstSection(savedSection({ progression: ["C", "H", 7, "toString", "Am"] }))?.progression).toEqual([
      "C",
      "Am",
    ]);
    expect(firstSection(savedSection({ progression: Array(40).fill("G") }))?.progression).toHaveLength(
      MAX_PROGRESSION_LENGTH,
    );
  });

  it("trims names and replaces blank ones", () => {
    expect(firstSection(savedSection({ name: "  Verse  " }))?.name).toBe("Verse");
    expect(firstSection(savedSection({ name: "   " }))?.name).toBe("Section 1");
  });

  it("clamps repeats", () => {
    expect(firstSection(savedSection({ repeats: 50 }))?.repeats).toBe(MAX_REPEATS);
    expect(firstSection(savedSection({ repeats: "twice" }))?.repeats).toBe(1);
  });

  it("falls back to the default pattern when unusable", () => {
    for (const pattern of [undefined, [], "x", [1, 2]]) {
      expect(firstSection(savedSection({ pattern }))?.pattern).toEqual(MAIN.pattern);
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
    expect(firstSection(savedSection({ pattern }))?.pattern).toEqual([
      [
        { stringNumber: 6, finger: "p" },
        { stringNumber: 1, finger: "a" },
      ],
    ]);
  });
});
