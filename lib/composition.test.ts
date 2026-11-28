import { describe, expect, it } from "vitest";
import * as C from "@/lib/composition";
import { addSection, createSection } from "@/lib/sections";

const start = C.DEFAULT_COMPOSITION; // one section "Main": C Am Dm G
const MAIN = start.sections[0].id;

/** Progression of the section with `id` (default: the first). */
const prog = (state: typeof start, id = MAIN) => state.sections.find((s) => s.id === id)!.progression;

describe("section progression", () => {
  it("appends a chord without modifying the original", () => {
    const next = C.addChord(start, MAIN, "E");
    expect(prog(next)).toEqual(["C", "Am", "Dm", "G", "E"]);
    expect(prog(start)).toEqual(["C", "Am", "Dm", "G"]);
  });

  it("only changes the targeted section", () => {
    const withVerse = addSection(start, createSection("Verse", "v"));
    const next = C.addChord(withVerse, "v", "Em");
    expect(prog(next, "v")).toEqual(["Em"]);
    expect(next.sections[0]).toBe(withVerse.sections[0]); // untouched, same object
  });

  it("removes only the chord at the given position", () => {
    const withTwoCs = C.addChord(start, MAIN, "C"); // C Am Dm G C
    expect(prog(C.removeChordAt(withTwoCs, MAIN, 0))).toEqual(["Am", "Dm", "G", "C"]);
  });

  it("stops at MAX_PROGRESSION_LENGTH", () => {
    let state = start;
    for (let i = 0; i < 30; i++) state = C.addChord(state, MAIN, "G");
    expect(prog(state)).toHaveLength(C.MAX_PROGRESSION_LENGTH);
  });

  it("clears", () => {
    expect(prog(C.clearProgression(start, MAIN))).toEqual([]);
  });

  it("ignores unknown section ids", () => {
    expect(C.addChord(start, "nope", "E").sections).toEqual(start.sections);
  });
});

describe("chord lists", () => {
  it("uniqueChords keeps first-appearance order", () => {
    expect(C.uniqueChords(["C", "Am", "C", "G", "Am"])).toEqual(["C", "Am", "G"]);
  });

  it("allChords spans every section", () => {
    const state = C.addChord(addSection(start, createSection("Verse", "v")), "v", "E");
    expect(C.allChords(state)).toEqual(["C", "Am", "Dm", "G", "E"]);
  });

  it("hasAnyChords", () => {
    expect(C.hasAnyChords(start)).toBe(true);
    expect(C.hasAnyChords(C.clearProgression(start, MAIN))).toBe(false);
  });
});

describe("tempo and mode", () => {
  it("clamps and rounds BPM", () => {
    expect(C.setBpm(start, 10).bpm).toBe(C.BPM_MIN);
    expect(C.setBpm(start, 999).bpm).toBe(C.BPM_MAX);
    expect(C.setBpm(start, 92.6).bpm).toBe(93);
  });

  it("sets the playback mode", () => {
    expect(C.setMode(start, "metro").mode).toBe("metro");
  });
});
