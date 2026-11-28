import { describe, expect, it } from "vitest";
import { DEFAULT_COMPOSITION } from "@/lib/composition";
import {
  addSection,
  createSection,
  deleteSection,
  displayName,
  duplicateSection,
  MAX_REPEATS,
  MAX_SECTION_NAME_LENGTH,
  MAX_SECTIONS,
  moveSection,
  newSectionId,
  renameSection,
  setRepeats,
  suggestSectionName,
} from "@/lib/sections";
import type { CompositionState } from "@/types";

/** A composition with sections A, B, C (ids "a", "b", "c"). */
function abc(): CompositionState {
  return {
    ...DEFAULT_COMPOSITION,
    sections: [createSection("A", "a"), createSection("B", "b"), createSection("C", "c")],
  };
}
const ids = (state: CompositionState) => state.sections.map((s) => s.id);

describe("adding", () => {
  it("appends, up to MAX_SECTIONS", () => {
    expect(ids(addSection(abc(), createSection("D", "d")))).toEqual(["a", "b", "c", "d"]);
    let state = abc();
    for (let i = 0; i < 20; i++) state = addSection(state, createSection("x"));
    expect(state.sections).toHaveLength(MAX_SECTIONS);
  });

  it("new sections are empty with one repeat", () => {
    const section = createSection("Verse");
    expect(section.progression).toEqual([]);
    expect(section.repeats).toBe(1);
    expect(section.pattern.length).toBeGreaterThan(0);
  });

  it("suggests unused names, then numbers", () => {
    expect(suggestSectionName(DEFAULT_COMPOSITION.sections)).toBe("Intro");
    const used = ["Intro", "Verse", "Chorus", "Bridge", "Outro"].map((n) => createSection(n));
    expect(suggestSectionName(used)).toBe("Section 6");
  });

  it("generates distinct ids", () => {
    const generated = new Set(Array.from({ length: 200 }, newSectionId));
    expect(generated.size).toBe(200);
  });
});

describe("renaming and repeats", () => {
  it("renames, capping the length", () => {
    expect(renameSection(abc(), "b", "Chorus").sections[1].name).toBe("Chorus");
    expect(renameSection(abc(), "b", "x".repeat(50)).sections[1].name).toHaveLength(MAX_SECTION_NAME_LENGTH);
  });

  it("displayName covers an empty name", () => {
    expect(displayName(createSection("  "))).toBe("Untitled section");
  });

  it("clamps repeats to 1..MAX_REPEATS", () => {
    expect(setRepeats(abc(), "a", 3).sections[0].repeats).toBe(3);
    expect(setRepeats(abc(), "a", 0).sections[0].repeats).toBe(1);
    expect(setRepeats(abc(), "a", 99).sections[0].repeats).toBe(MAX_REPEATS);
  });
});

describe("duplicate, move, delete", () => {
  it("duplicates right after the original, as an independent copy", () => {
    const state = duplicateSection(abc(), "a", "a2");
    expect(ids(state)).toEqual(["a", "a2", "b", "c"]);
    expect(state.sections[1].name).toBe("A (copy)");
  });

  it("moves left and right, ignoring the ends", () => {
    expect(ids(moveSection(abc(), "b", -1))).toEqual(["b", "a", "c"]);
    expect(ids(moveSection(abc(), "b", 1))).toEqual(["a", "c", "b"]);
    expect(ids(moveSection(abc(), "a", -1))).toEqual(["a", "b", "c"]);
    expect(ids(moveSection(abc(), "c", 1))).toEqual(["a", "b", "c"]);
  });

  it("deletes, but never the last section", () => {
    expect(ids(deleteSection(abc(), "b"))).toEqual(["a", "c"]);
    expect(deleteSection(DEFAULT_COMPOSITION, DEFAULT_COMPOSITION.sections[0].id).sections).toHaveLength(1);
  });

  it("never modifies the input", () => {
    const state = abc();
    const copy = structuredClone(state);
    moveSection(state, "a", 1);
    duplicateSection(state, "a");
    deleteSection(state, "a");
    renameSection(state, "a", "Z");
    expect(state).toEqual(copy);
  });
});
