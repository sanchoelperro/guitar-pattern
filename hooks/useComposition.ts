// The composition "ViewModel": holds the state and exposes actions.
// Only usable from Client Components (hooks need the browser runtime).
//
// Every action passes a function to setComposition: React calls it with the
// latest state, so rapid clicks never work from a stale copy.
//
// Persistence: the initial state is read from localStorage, and every change
// is saved back. Reading storage during the first render is safe only
// because the Composer is rendered in the browser only (see
// components/ComposerLoader.tsx); a prerendered component could not do this.

import { useEffect, useState } from "react";
import * as Composition from "@/lib/composition";
import { loadComposition, saveComposition } from "@/lib/storage";
import type { ChordName, CompositionState, Pattern, PlaybackMode } from "@/types";

export function useComposition() {
  // The function form runs once, on the first render only (lazy initializer).
  const [composition, setComposition] = useState<CompositionState>(
    () => loadComposition() ?? Composition.DEFAULT_COMPOSITION,
  );

  // Keep storage in sync with state (like saving settings on PropertyChanged).
  useEffect(() => {
    saveComposition(composition);
  }, [composition]);

  return {
    composition,
    addChord: (chord: ChordName) => setComposition((prev) => Composition.addChord(prev, chord)),
    removeChordAt: (index: number) => setComposition((prev) => Composition.removeChordAt(prev, index)),
    clearProgression: () => setComposition((prev) => Composition.clearProgression(prev)),
    setPattern: (pattern: Pattern) => setComposition((prev) => Composition.setPattern(prev, pattern)),
    setBpm: (bpm: number) => setComposition((prev) => Composition.setBpm(prev, bpm)),
    setMode: (mode: PlaybackMode) => setComposition((prev) => Composition.setMode(prev, mode)),
    /** Starts over with the default composition. */
    reset: () => setComposition(Composition.DEFAULT_COMPOSITION),
  };
}
