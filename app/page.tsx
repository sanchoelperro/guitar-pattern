// Phase 2 preview page: shows every chord diagram and every preset pattern
// so they can be checked by eye. Replaced by the real composer in Phase 3.
//
// This page is a Server Component. It can still render ChordDiagram, which
// is a Client Component; the chord data is passed to it as props.

import BeatSlot from "@/components/BeatSlot";
import ChordDiagram from "@/components/ChordDiagram";
import { CHORD_NAMES, CHORDS } from "@/lib/chordData";
import { countLabel } from "@/lib/counts";
import { PATTERN_PRESETS } from "@/lib/patternPresets";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 p-8 font-sans text-stone-800">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Guitar Pattern</h1>
        <p className="text-stone-600">Phase 2 preview: chord diagrams and pattern slots.</p>
      </header>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Chords</h2>
        <div className="flex flex-wrap gap-6">
          {CHORD_NAMES.map((name) => (
            <ChordDiagram key={name} chord={CHORDS[name]} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Preset patterns</h2>
        <div className="flex flex-col gap-4">
          {PATTERN_PRESETS.map((preset) => (
            <div key={preset.name}>
              <h3 className="mb-1 font-medium">{preset.name}</h3>
              <div className="flex gap-1">
                {preset.beats.map((beat, index) => (
                  // Index as key is fine here: preset beats never reorder.
                  <BeatSlot key={index} beat={beat} countLabel={countLabel(index)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
