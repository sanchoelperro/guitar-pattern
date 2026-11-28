// Pure state transitions for a composition. Each function takes the current
// state and returns a NEW state object (never modifies the old one), much
// like a C# record with a `with` expression. hooks/useComposition.ts wires
// these into React state.

import { PATTERN_PRESETS } from "@/lib/patternPresets";
import type { ChordName, CompositionState, Pattern, PlaybackMode } from "@/types";

export const BPM_MIN = 40;
export const BPM_MAX = 200;
/** Keeps the progression to a manageable length on screen and in the PDF. */
export const MAX_PROGRESSION_LENGTH = 16;

/** What a new composition starts with. */
export const DEFAULT_COMPOSITION: CompositionState = {
  progression: ["C", "Am", "Dm", "G"],
  pattern: PATTERN_PRESETS[0].beats,
  bpm: 80,
  mode: "synth",
};

/** Appends a chord; ignored once the progression is full. */
export function addChord(state: CompositionState, chord: ChordName): CompositionState {
  if (state.progression.length >= MAX_PROGRESSION_LENGTH) return state;
  return { ...state, progression: [...state.progression, chord] };
}

/** Removes the chord at `index` (0-based). The same chord may appear several times. */
export function removeChordAt(state: CompositionState, index: number): CompositionState {
  return { ...state, progression: state.progression.filter((_, i) => i !== index) };
}

export function clearProgression(state: CompositionState): CompositionState {
  return { ...state, progression: [] };
}

export function setPattern(state: CompositionState, pattern: Pattern): CompositionState {
  return { ...state, pattern };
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
