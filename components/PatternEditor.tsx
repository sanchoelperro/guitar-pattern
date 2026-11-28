"use client";
// Pattern editor: preset buttons, the pattern as clickable beat slots, and a
// string x finger grid for the selected beat.
//
// The pattern itself belongs to the composition (passed in + onChange).
// Which beat is selected is UI-only, so it is local state here.

import { useState, type ReactNode } from "react";
import BeatSlot from "@/components/BeatSlot";
import StringFingerGrid from "@/components/StringFingerGrid";
import { countLabel } from "@/lib/counts";
import {
  addBeat,
  clearBeat,
  MAX_BEATS,
  MIN_BEATS,
  patternsEqual,
  removeBeatAt,
  toggleNote,
} from "@/lib/patternEditing";
import { PATTERN_PRESETS } from "@/lib/patternPresets";
import type { Pattern } from "@/types";

type PatternEditorProps = {
  pattern: Pattern;
  onChange: (pattern: Pattern) => void;
  /** Index of the beat currently playing, or null when stopped. */
  activeBeatIndex?: number | null;
};

export default function PatternEditor({ pattern, onChange, activeBeatIndex = null }: PatternEditorProps) {
  const [selectedBeatIndex, setSelectedBeatIndex] = useState(0);

  // Derived, not stored: if the pattern got shorter, fall back to its last beat.
  const selected = Math.min(selectedBeatIndex, pattern.length - 1);

  function handleAddBeat() {
    onChange(addBeat(pattern));
    setSelectedBeatIndex(pattern.length); // select the new beat
  }

  function handleRemoveBeat() {
    onChange(removeBeatAt(pattern, selected));
    setSelectedBeatIndex(Math.max(0, selected - 1));
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PATTERN_PRESETS.map((preset) => {
          const isCurrent = patternsEqual(preset.beats, pattern);
          return (
            <button
              key={preset.name}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => {
                onChange(preset.beats);
                setSelectedBeatIndex(0);
              }}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                isCurrent
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-stone-300 bg-white text-stone-800 hover:border-teal-600"
              }`}
            >
              {preset.name}
            </button>
          );
        })}
      </div>

      {/* Beat slots: click one to edit it below */}
      <div className="flex flex-wrap items-end gap-1">
        {pattern.map((beat, index) => (
          // Index keys: beats have no identity of their own besides position.
          <button
            key={index}
            type="button"
            onClick={() => setSelectedBeatIndex(index)}
            aria-label={`Edit count ${countLabel(index)} (slot ${index + 1})`}
            className={`rounded-lg p-0.5 ${index === selected ? "ring-2 ring-teal-600" : ""}`}
          >
            <BeatSlot beat={beat} countLabel={countLabel(index)} isActive={index === activeBeatIndex} />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <EditorButton onClick={handleAddBeat} disabled={pattern.length >= MAX_BEATS}>
          + Add beat
        </EditorButton>
        <EditorButton onClick={handleRemoveBeat} disabled={pattern.length <= MIN_BEATS}>
          − Remove selected beat
        </EditorButton>
        <EditorButton onClick={() => onChange(clearBeat(pattern, selected))}>
          Clear selected beat
        </EditorButton>
      </div>

      {/* Grid for the selected beat */}
      <div>
        <h3 className="mb-1 font-medium">
          Editing count {countLabel(selected)} (slot {selected + 1} of {pattern.length})
        </h3>
        <StringFingerGrid
          beat={pattern[selected]}
          onToggle={(stringNumber, finger) =>
            onChange(toggleNote(pattern, selected, stringNumber, finger))
          }
        />
      </div>
    </div>
  );
}

type EditorButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
};

function EditorButton({ onClick, disabled = false, children }: EditorButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-stone-700 hover:border-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
