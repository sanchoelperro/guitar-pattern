// The printed (PDF) layout, MelBay style. Hidden on screen, shown only when
// printing (`hidden print:block`), so Ctrl+P also prints a clean sheet.
// Chord diagrams appear once for the whole piece, then each section with
// its own progression and pattern. No BPM on the sheet (decided in the spec).

import ChordDiagramRow from "@/components/ChordDiagramRow";
import PatternTable from "@/components/PatternTable";
import { allChords } from "@/lib/composition";
import { displayName } from "@/lib/sections";
import type { CompositionState } from "@/types";

type PrintViewProps = {
  title: string;
  /** Export date, already formatted; empty when printing without exporting. */
  date: string;
  composition: CompositionState;
};

/** Diagrams are drawn at 4x so they stay sharp on paper. */
const PRINT_PIXEL_RATIO = 4;

const LEGEND: { finger: string; name: string }[] = [
  { finger: "p", name: "thumb (pulgar)" },
  { finger: "i", name: "index (índice)" },
  { finger: "m", name: "middle (medio)" },
  { finger: "a", name: "ring (anular)" },
];

export default function PrintView({ title, date, composition }: PrintViewProps) {
  const { sections } = composition;
  const hasSeveralSections = sections.length > 1;

  return (
    <article className="print-view hidden font-sans text-stone-900 print:block">
      <header className="mb-6 border-b-2 border-stone-800 pb-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-stone-600">Classical guitar · chord progression and fingerpicking pattern</p>
        {hasSeveralSections && (
          <p className="mt-1 text-sm text-stone-600">
            Form: {sections.map((s) => displayName(s) + (s.repeats > 1 ? ` ×${s.repeats}` : "")).join(" → ")}
          </p>
        )}
      </header>

      <section className="mb-6 break-inside-avoid">
        <h2 className="mb-2 text-lg font-semibold">Chord diagrams</h2>
        <ChordDiagramRow progression={allChords(composition)} diagramWidth={100} minPixelRatio={PRINT_PIXEL_RATIO} />
      </section>

      {sections.map((section) => (
        <section key={section.id} className="mb-6 break-inside-avoid">
          <h2 className="mb-2 text-lg font-semibold">
            {hasSeveralSections ? displayName(section) : "Chord progression"}
            {section.repeats > 1 && <span className="font-normal text-stone-600"> ×{section.repeats}</span>}
          </h2>
          {section.progression.length === 0 ? (
            <p className="mb-3 text-stone-500">No chords.</p>
          ) : (
            <div className="mb-3 flex flex-wrap gap-2">
              {section.progression.map((chord, index) => (
                <span key={index} className="rounded-full bg-teal-600 px-3 py-0.5 font-semibold text-white">
                  {chord}
                </span>
              ))}
            </div>
          )}
          <PatternTable pattern={section.pattern} />
        </section>
      ))}

      <section className="mb-8 break-inside-avoid text-sm">
        <h2 className="mb-1 text-base font-semibold">Legend</h2>
        <p className="mb-1">
          Each chord is held for one full pass of the pattern. Notes in the same column are plucked together.
        </p>
        <ul className="flex flex-wrap gap-x-6">
          {LEGEND.map((item) => (
            <li key={item.finger}>
              <span className="font-mono font-bold">{item.finger}</span> = {item.name}
            </li>
          ))}
        </ul>
        <p className="mt-1">Strings: 6 = low E · 5 = A · 4 = D · 3 = G · 2 = B · 1 = high e</p>
      </section>

      <footer className="border-t border-stone-300 pt-2 text-xs text-stone-500">
        Created with Guitar Pattern{date && ` · ${date}`}
      </footer>
    </article>
  );
}
