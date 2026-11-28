import { describe, expect, it } from "vitest";
import * as C from "@/lib/composition";

const start = C.DEFAULT_COMPOSITION; // progression C Am Dm G

describe("progression", () => {
  it("appends a chord without modifying the original", () => {
    const next = C.addChord(start, "E");
    expect(next.progression).toEqual(["C", "Am", "Dm", "G", "E"]);
    expect(start.progression).toEqual(["C", "Am", "Dm", "G"]);
  });

  it("removes only the chord at the given position", () => {
    const withTwoCs = C.addChord(start, "C"); // C Am Dm G C
    expect(C.removeChordAt(withTwoCs, 0).progression).toEqual(["Am", "Dm", "G", "C"]);
  });

  it("stops at MAX_PROGRESSION_LENGTH", () => {
    let state = start;
    for (let i = 0; i < 30; i++) state = C.addChord(state, "G");
    expect(state.progression).toHaveLength(C.MAX_PROGRESSION_LENGTH);
  });

  it("clears", () => {
    expect(C.clearProgression(start).progression).toEqual([]);
  });

  it("uniqueChords keeps first-appearance order", () => {
    expect(C.uniqueChords(["C", "Am", "C", "G", "Am"])).toEqual(["C", "Am", "G"]);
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
