// Pure logic for chord diagrams: turns a ChordShape into "what to draw".
// No canvas code here, so this can be reasoned about (and tested) on its own.
// components/ChordDiagram.tsx does the actual painting.

import type { ChordShape, LeftHandFinger } from "@/types";

/** Number of fret rows shown in a diagram. */
export const VISIBLE_FRETS = 4;

/** A single finger dot. stringIndex 0 = low E ... 5 = high e. */
export type DiagramDot = {
  stringIndex: number;
  /** Row in the diagram, 1..VISIBLE_FRETS (1 = the row nearest the top). */
  row: number;
  finger: LeftHandFinger;
};

/** One finger pressing several strings at the same fret. */
export type DiagramBarre = {
  fromStringIndex: number; // lowest-pitched string covered
  toStringIndex: number; // highest-pitched string covered
  row: number;
  finger: LeftHandFinger;
};

export type DiagramMarks = {
  /**
   * Fret number of the top row. 1 means the diagram starts at the nut
   * (drawn as a thick line); anything higher is labelled e.g. "5fr".
   */
  baseFret: number;
  dots: DiagramDot[];
  barres: DiagramBarre[];
  openStringIndexes: number[]; // drawn as ○ above the nut
  mutedStringIndexes: number[]; // drawn as × above the nut
};

export function getDiagramMarks(chord: ChordShape): DiagramMarks {
  const frettedFrets = chord.frets.filter((f): f is number => f !== null && f > 0);
  const highestFret = Math.max(0, ...frettedFrets);
  const lowestFret = Math.min(...frettedFrets);

  // Show the chord from the nut if it fits in the visible frets; otherwise
  // start the diagram at the lowest fretted note.
  const baseFret = highestFret <= VISIBLE_FRETS ? 1 : lowestFret;

  const openStringIndexes: number[] = [];
  const mutedStringIndexes: number[] = [];
  const dots: DiagramDot[] = [];

  chord.frets.forEach((fret, stringIndex) => {
    if (fret === null) {
      mutedStringIndexes.push(stringIndex);
      return;
    }
    if (fret === 0) {
      openStringIndexes.push(stringIndex);
      return;
    }
    const finger = chord.fingers[stringIndex];
    if (finger === null) {
      // A fretted string must say which finger presses it; this is a data bug.
      throw new Error(`Chord ${chord.name}: string index ${stringIndex} is fretted but has no finger`);
    }
    dots.push({ stringIndex, row: fret - baseFret + 1, finger });
  });

  // Barre detection: the same finger at the same row on 2+ strings.
  // Those dots are replaced by one bar spanning from the first to the last.
  const barres: DiagramBarre[] = [];
  const groups = new Map<string, DiagramDot[]>(); // key "finger@row"
  for (const dot of dots) {
    const key = `${dot.finger}@${dot.row}`;
    groups.set(key, [...(groups.get(key) ?? []), dot]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const indexes = group.map((d) => d.stringIndex);
    barres.push({
      fromStringIndex: Math.min(...indexes),
      toStringIndex: Math.max(...indexes),
      row: group[0].row,
      finger: group[0].finger,
    });
  }
  const barreKeys = new Set(barres.map((b) => `${b.finger}@${b.row}`));
  const singleDots = dots.filter((d) => !barreKeys.has(`${d.finger}@${d.row}`));

  return { baseFret, dots: singleDots, barres, openStringIndexes, mutedStringIndexes };
}

/** Short text description, used as the canvas's accessible label. */
export function describeChord(chord: ChordShape): string {
  const frets = chord.frets.map((f) => (f === null ? "x" : String(f))).join(" ");
  return `${chord.name} chord, strings low to high: ${frets}`;
}
