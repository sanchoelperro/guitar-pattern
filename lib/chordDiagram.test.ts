import { describe, expect, it } from "vitest";
import { getDiagramMarks } from "@/lib/chordDiagram";
import { CHORDS } from "@/lib/chordData";
import type { ChordShape } from "@/types";

describe("getDiagramMarks", () => {
  it("D: open/muted markers and three dots, starting at the nut", () => {
    const marks = getDiagramMarks(CHORDS.D);
    expect(marks.baseFret).toBe(1);
    expect(marks.mutedStringIndexes).toEqual([0, 1]);
    expect(marks.openStringIndexes).toEqual([2]);
    expect(marks.dots).toHaveLength(3);
    expect(marks.barres).toEqual([]);
  });

  it("F (small): finger 1 becomes a barre over B and e", () => {
    const marks = getDiagramMarks(CHORDS.F);
    expect(marks.barres).toEqual([{ fromStringIndex: 4, toStringIndex: 5, row: 1, finger: 1 }]);
    expect(marks.dots.map((d) => d.finger)).toEqual([3, 2]);
  });

  it("Bm: barre from the A string to high e at fret 2", () => {
    const marks = getDiagramMarks(CHORDS.Bm);
    expect(marks.barres).toEqual([{ fromStringIndex: 1, toStringIndex: 5, row: 2, finger: 1 }]);
    expect(marks.dots).toHaveLength(3);
  });

  it("starts above the nut for chords beyond fret 4", () => {
    // D shape moved up: frets x x 0 7 8 7 would need frets 7-8.
    const high: ChordShape = { name: "D", frets: [null, null, 0, 7, 8, 7], fingers: [null, null, null, 1, 3, 2] };
    const marks = getDiagramMarks(high);
    expect(marks.baseFret).toBe(7);
    expect(marks.dots.map((d) => d.row)).toEqual([1, 2, 1]);
  });

  it("throws on a fretted string without a finger", () => {
    const broken: ChordShape = { name: "C", frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, null, null, 1, null] };
    expect(() => getDiagramMarks(broken)).toThrow(/no finger/);
  });
});
