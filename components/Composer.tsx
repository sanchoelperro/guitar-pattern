"use client";
// The main composer screen. It owns the composition state (via the
// useComposition hook) and passes data + callbacks down to stateless children.

import BeatSlot from "@/components/BeatSlot";
import ChordDiagramRow from "@/components/ChordDiagramRow";
import ChordPalette from "@/components/ChordPalette";
import ChordProgression from "@/components/ChordProgression";
import { useComposition } from "@/hooks/useComposition";
import { MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import { countLabel } from "@/lib/counts";
import type { ReactNode } from "react";

export default function Composer() {
  const { composition, addChord, removeChordAt, clearProgression } = useComposition();
  const isFull = composition.progression.length >= MAX_PROGRESSION_LENGTH;

  return (
    <div className="flex flex-col gap-8">
      <Section title="Chord palette">
        <ChordPalette onSelect={addChord} disabled={isFull} />
        {isFull && (
          <p className="mt-2 text-sm text-stone-500">
            Progression is full ({MAX_PROGRESSION_LENGTH} chords).
          </p>
        )}
      </Section>

      <Section title="Progression">
        <ChordProgression
          progression={composition.progression}
          onRemove={removeChordAt}
          onClear={clearProgression}
        />
      </Section>

      <Section title="Chord diagrams">
        <ChordDiagramRow progression={composition.progression} />
      </Section>

      {/* Read-only for now; the pattern editor arrives in Phase 4. */}
      <Section title="Pattern">
        <div className="flex gap-1">
          {composition.pattern.map((beat, index) => (
            <BeatSlot key={index} beat={beat} countLabel={countLabel(index)} />
          ))}
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
