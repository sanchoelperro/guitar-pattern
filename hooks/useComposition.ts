// The composition "ViewModel": holds the state and exposes actions.
// Only usable from Client Components (hooks need the browser runtime).
//
// Every action passes a function to setComposition: React calls it with the
// latest state, so rapid clicks never work from a stale copy.

import { useState } from "react";
import * as Composition from "@/lib/composition";
import type { ChordName, CompositionState, Pattern, PlaybackMode } from "@/types";

export function useComposition(initial: CompositionState = Composition.DEFAULT_COMPOSITION) {
  const [composition, setComposition] = useState<CompositionState>(initial);

  return {
    composition,
    addChord: (chord: ChordName) => setComposition((prev) => Composition.addChord(prev, chord)),
    removeChordAt: (index: number) => setComposition((prev) => Composition.removeChordAt(prev, index)),
    clearProgression: () => setComposition((prev) => Composition.clearProgression(prev)),
    setPattern: (pattern: Pattern) => setComposition((prev) => Composition.setPattern(prev, pattern)),
    setBpm: (bpm: number) => setComposition((prev) => Composition.setBpm(prev, bpm)),
    setMode: (mode: PlaybackMode) => setComposition((prev) => Composition.setMode(prev, mode)),
  };
}
