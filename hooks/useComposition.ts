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
import * as Sections from "@/lib/sections";
import { loadComposition, saveComposition } from "@/lib/storage";
import type { ChordName, CompositionState, Pattern, PlaybackMode, Section } from "@/types";

export function useComposition() {
  // The function form runs once, on the first render only (lazy initializer).
  const [composition, setComposition] = useState<CompositionState>(
    () => loadComposition() ?? Composition.DEFAULT_COMPOSITION,
  );

  // Keep storage in sync with state (like saving settings on PropertyChanged).
  useEffect(() => {
    saveComposition(composition);
  }, [composition]);

  // Shorthand: apply a pure (state) -> state function.
  const apply = (change: (prev: CompositionState) => CompositionState) => setComposition(change);

  return {
    composition,

    // Whole piece
    setBpm: (bpm: number) => apply((prev) => Composition.setBpm(prev, bpm)),
    setMode: (mode: PlaybackMode) => apply((prev) => Composition.setMode(prev, mode)),
    /** Starts over with the default composition. */
    reset: () => setComposition(Composition.DEFAULT_COMPOSITION),

    // One section's chords and pattern
    addChord: (sectionId: string, chord: ChordName) =>
      apply((prev) => Composition.addChord(prev, sectionId, chord)),
    removeChordAt: (sectionId: string, index: number) =>
      apply((prev) => Composition.removeChordAt(prev, sectionId, index)),
    clearProgression: (sectionId: string) => apply((prev) => Composition.clearProgression(prev, sectionId)),
    setPattern: (sectionId: string, pattern: Pattern) =>
      apply((prev) => Composition.setPattern(prev, sectionId, pattern)),

    // The section list
    addSection: (section: Section) => apply((prev) => Sections.addSection(prev, section)),
    renameSection: (sectionId: string, name: string) =>
      apply((prev) => Sections.renameSection(prev, sectionId, name)),
    setRepeats: (sectionId: string, repeats: number) =>
      apply((prev) => Sections.setRepeats(prev, sectionId, repeats)),
    duplicateSection: (sectionId: string, newId: string) =>
      apply((prev) => Sections.duplicateSection(prev, sectionId, newId)),
    moveSection: (sectionId: string, offset: -1 | 1) =>
      apply((prev) => Sections.moveSection(prev, sectionId, offset)),
    deleteSection: (sectionId: string) => apply((prev) => Sections.deleteSection(prev, sectionId)),
  };
}
