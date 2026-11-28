// Grid of chord buttons. Clicking one reports the chord to the parent via
// onSelect; this component holds no state of its own.

import { CHORD_NAMES } from "@/lib/chordData";
import type { ChordName } from "@/types";

type ChordPaletteProps = {
  onSelect: (chord: ChordName) => void;
  /** True when the progression is full. */
  disabled?: boolean;
};

// Minor chord names end in "m" (Am, Em ...); everything else is major.
const MAJOR = CHORD_NAMES.filter((name) => !name.endsWith("m"));
const MINOR = CHORD_NAMES.filter((name) => name.endsWith("m"));

export default function ChordPalette({ onSelect, disabled = false }: ChordPaletteProps) {
  return (
    <div className="flex flex-col gap-2">
      <ChordButtonRow label="Major" chords={MAJOR} onSelect={onSelect} disabled={disabled} />
      <ChordButtonRow label="Minor" chords={MINOR} onSelect={onSelect} disabled={disabled} />
    </div>
  );
}

type ChordButtonRowProps = {
  label: string;
  chords: ChordName[];
  onSelect: (chord: ChordName) => void;
  disabled: boolean;
};

function ChordButtonRow({ label, chords, onSelect, disabled }: ChordButtonRowProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 text-sm text-stone-500">{label}</span>
      {chords.map((chord) => (
        <button
          key={chord}
          type="button"
          onClick={() => onSelect(chord)}
          disabled={disabled}
          className="w-12 rounded-md border border-stone-300 bg-white py-2 font-semibold text-stone-800 hover:border-teal-600 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {chord}
        </button>
      ))}
    </div>
  );
}
