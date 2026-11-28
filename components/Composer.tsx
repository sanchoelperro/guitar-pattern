"use client";
// The main composer screen. It owns the composition state (useComposition)
// and the playback controller (usePlayback), and passes data + callbacks
// down to stateless children.

import ChordDiagramRow from "@/components/ChordDiagramRow";
import ChordPalette from "@/components/ChordPalette";
import ChordProgression from "@/components/ChordProgression";
import PatternEditor from "@/components/PatternEditor";
import Transport from "@/components/Transport";
import { useComposition } from "@/hooks/useComposition";
import { usePlayback } from "@/hooks/usePlayback";
import { MAX_PROGRESSION_LENGTH } from "@/lib/composition";
import type { ReactNode } from "react";

export default function Composer() {
  const { composition, addChord, removeChordAt, clearProgression, setPattern, setBpm, setMode } =
    useComposition();
  const playback = usePlayback(composition);
  const isFull = composition.progression.length >= MAX_PROGRESSION_LENGTH;

  return (
    <div className="flex flex-col gap-8">
      <Transport
        isPlaying={playback.isPlaying}
        canPlay={composition.progression.length > 0}
        onPlay={playback.play}
        onStop={playback.stop}
        bpm={composition.bpm}
        onBpmChange={setBpm}
        mode={composition.mode}
        onModeChange={setMode}
      />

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
          activeIndex={playback.position?.chordIndex ?? null}
        />
      </Section>

      <Section title="Chord diagrams">
        <ChordDiagramRow progression={composition.progression} />
      </Section>

      <Section title="Pattern">
        <PatternEditor
          pattern={composition.pattern}
          onChange={setPattern}
          activeBeatIndex={playback.position?.beatIndex ?? null}
        />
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
