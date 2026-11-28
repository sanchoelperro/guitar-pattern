// One diagram per distinct chord in the progression, in order of first use.

import ChordDiagram from "@/components/ChordDiagram";
import { CHORDS } from "@/lib/chordData";
import { uniqueChords } from "@/lib/composition";
import type { ChordName } from "@/types";

type ChordDiagramRowProps = {
  progression: ChordName[];
  /** Passed through to each ChordDiagram (see its props). */
  diagramWidth?: number;
  minPixelRatio?: number;
};

export default function ChordDiagramRow({ progression, diagramWidth, minPixelRatio }: ChordDiagramRowProps) {
  const chords = uniqueChords(progression);
  if (chords.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-6">
      {chords.map((name) => (
        <ChordDiagram key={name} chord={CHORDS[name]} width={diagramWidth} minPixelRatio={minPixelRatio} />
      ))}
    </div>
  );
}
