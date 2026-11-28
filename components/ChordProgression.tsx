// The chosen chords as removable pills, in playing order.

import type { ChordName } from "@/types";

type ChordProgressionProps = {
  progression: ChordName[];
  onRemove: (index: number) => void;
  onClear: () => void;
  /** Index of the chord currently playing, or null when stopped. */
  activeIndex?: number | null;
};

export default function ChordProgression({
  progression,
  onRemove,
  onClear,
  activeIndex = null,
}: ChordProgressionProps) {
  if (progression.length === 0) {
    return <p className="text-stone-500">No chords yet. Pick some from the palette.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {progression.map((chord, index) => (
        // Index keys are fine here: pills hold no internal state, and the
        // same chord can appear more than once, so the name alone isn't unique.
        <span
          key={index}
          className={`flex items-center gap-1 rounded-full py-1 pl-3 pr-1 font-semibold text-white ${
            index === activeIndex ? "bg-teal-800 ring-4 ring-teal-300" : "bg-teal-600"
          }`}
        >
          {chord}
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={`Remove ${chord} (position ${index + 1})`}
            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-teal-800"
          >
            ×
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="ml-2 text-sm text-stone-500 underline hover:text-stone-800"
      >
        Clear
      </button>
    </div>
  );
}
