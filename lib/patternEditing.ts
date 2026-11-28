// Pure editing operations on a Pattern. Like lib/composition.ts, every
// function returns a NEW pattern and never modifies its input; untouched
// beats are reused as-is.
//
// Musical rule enforced here: within one beat, a string is plucked by at
// most one finger, and a finger plucks at most one string.

import type { Beat, Note, Pattern, RightHandFinger, StringNumber } from "@/types";

export const MIN_BEATS = 1;
export const MAX_BEATS = 16;

/** The finger plucking `stringNumber` in this beat, or null if it's silent. */
export function fingerOnString(beat: Beat, stringNumber: StringNumber): RightHandFinger | null {
  return beat.find((note) => note.stringNumber === stringNumber)?.finger ?? null;
}

/**
 * Keeps notes in a fixed order (bass string first) so two beats with the
 * same notes always look identical. patternsEqual() relies on this.
 */
function sortBeat(beat: Beat): Beat {
  return [...beat].sort((a, b) => b.stringNumber - a.stringNumber);
}

/**
 * Grid click on (string, finger) in one beat:
 * - that exact note already there -> remove it
 * - otherwise -> set it, first removing any other note on the same string
 *   and any other string the same finger was plucking.
 */
export function toggleNote(
  pattern: Pattern,
  beatIndex: number,
  stringNumber: StringNumber,
  finger: RightHandFinger,
): Pattern {
  return pattern.map((beat, i) => {
    if (i !== beatIndex) return beat;

    const alreadySet = beat.some((n) => n.stringNumber === stringNumber && n.finger === finger);
    const others = beat.filter((n) => n.stringNumber !== stringNumber && n.finger !== finger);
    if (alreadySet) return sortBeat(others);

    const added: Note = { stringNumber, finger };
    return sortBeat([...others, added]);
  });
}

/** Removes every note from one beat, leaving a rest. */
export function clearBeat(pattern: Pattern, beatIndex: number): Pattern {
  return pattern.map((beat, i) => (i === beatIndex ? [] : beat));
}

/** Appends an empty beat (a rest); ignored at MAX_BEATS. */
export function addBeat(pattern: Pattern): Pattern {
  if (pattern.length >= MAX_BEATS) return pattern;
  return [...pattern, []];
}

/** Removes the beat at `beatIndex`; ignored at MIN_BEATS. */
export function removeBeatAt(pattern: Pattern, beatIndex: number): Pattern {
  if (pattern.length <= MIN_BEATS) return pattern;
  return pattern.filter((_, i) => i !== beatIndex);
}

/**
 * True when both patterns contain the same notes in the same beats.
 * Used to highlight the preset button that matches the current pattern.
 * Comparing JSON is safe because beats are always kept in sorted order.
 */
export function patternsEqual(a: Pattern, b: Pattern): boolean {
  return JSON.stringify(a.map(sortBeat)) === JSON.stringify(b.map(sortBeat));
}
