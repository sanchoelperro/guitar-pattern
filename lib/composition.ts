// Pure state transitions for a composition. Each function takes the current
// state and returns a NEW state object (never modifies the old one), much
// like a C# record with a `with` expression. hooks/useComposition.ts wires
// these into React state.
//
// Section-list operations (add, rename, reorder ...) live in lib/sections.ts.

import { PATTERN_PRESETS } from "@/lib/patternPresets";
import type { ChordName, CompositionState, Pattern, PlaybackMode, Section } from "@/types";

export const BPM_MIN = 40;
export const BPM_MAX = 200;
/** Per section; keeps a progression manageable on screen and in the PDF. */
export const MAX_PROGRESSION_LENGTH = 16;

/** What a new composition starts with. */
export const DEFAULT_COMPOSITION: CompositionState = {
  sections: [
    {
      id: "section-main",
      name: "Main",
      progression: ["C", "Am", "Dm", "G"],
      pattern: PATTERN_PRESETS[0].beats,
      repeats: 1,
    },
  ],
  bpm: 80,
  mode: "synth",
};

/**
 * Applies `update` to the section with `sectionId`; other sections are
 * reused as-is. Unknown ids leave the state unchanged.
 */
export function updateSection(
  state: CompositionState,
  sectionId: string,
  update: (section: Section) => Section,
): CompositionState {
  return {
    ...state,
    sections: state.sections.map((s) => (s.id === sectionId ? update(s) : s)),
  };
}

/** Appends a chord to a section; ignored once its progression is full. */
export function addChord(state: CompositionState, sectionId: string, chord: ChordName): CompositionState {
  return updateSection(state, sectionId, (s) =>
    s.progression.length >= MAX_PROGRESSION_LENGTH ? s : { ...s, progression: [...s.progression, chord] },
  );
}

/** Removes the chord at `index` (0-based). The same chord may appear several times. */
export function removeChordAt(state: CompositionState, sectionId: string, index: number): CompositionState {
  return updateSection(state, sectionId, (s) => ({
    ...s,
    progression: s.progression.filter((_, i) => i !== index),
  }));
}

export function clearProgression(state: CompositionState, sectionId: string): CompositionState {
  return updateSection(state, sectionId, (s) => ({ ...s, progression: [] }));
}

export function setPattern(state: CompositionState, sectionId: string, pattern: Pattern): CompositionState {
  return updateSection(state, sectionId, (s) => ({ ...s, pattern }));
}

/** Sets the tempo, rounded and clamped to BPM_MIN..BPM_MAX. */
export function setBpm(state: CompositionState, bpm: number): CompositionState {
  const clamped = Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
  return { ...state, bpm: clamped };
}

export function setMode(state: CompositionState, mode: PlaybackMode): CompositionState {
  return { ...state, mode };
}

/** Chords in order of first appearance, without repeats: C Am C G -> C Am G. */
export function uniqueChords(progression: ChordName[]): ChordName[] {
  return [...new Set(progression)];
}

/** Every chord used anywhere in the composition, in order of first use. */
export function allChords(state: CompositionState): ChordName[] {
  return uniqueChords(state.sections.flatMap((s) => s.progression));
}

/** True if at least one section has chords, i.e. there is something to play. */
export function hasAnyChords(state: CompositionState): boolean {
  return state.sections.some((s) => s.progression.length > 0);
}
