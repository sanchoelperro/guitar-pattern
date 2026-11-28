// Playback controls: Play/Stop, Guitar/Click mode, and the BPM slider.
// While the guitar recordings load on the first Play, the button reads
// "Loading…"; clicking it then cancels (same as Stop).
// All values come from the parent; changes are reported via callbacks
// ("controlled" inputs, like a TwoWay binding owned by the ViewModel).

import { BPM_MAX, BPM_MIN } from "@/lib/composition";
import type { PlaybackMode } from "@/types";

type TransportProps = {
  isPlaying: boolean;
  isLoading: boolean;
  /** A short status line, e.g. when the guitar sound fell back to the simple tone. */
  notice: string | null;
  canPlay: boolean;
  onPlay: () => void;
  onStop: () => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  mode: PlaybackMode;
  onModeChange: (mode: PlaybackMode) => void;
};

const MODES: { value: PlaybackMode; label: string }[] = [
  // The stored value stays "synth" so saved compositions keep working.
  { value: "synth", label: "Guitar" },
  { value: "metro", label: "Click" },
];

export default function Transport(props: TransportProps) {
  const { isPlaying, isLoading, notice, canPlay, onPlay, onStop, bpm, onBpmChange, mode, onModeChange } = props;
  const busy = isPlaying || isLoading;

  return (
    <div className="flex flex-wrap items-center gap-6 rounded-lg border border-stone-200 bg-white p-4">
      <button
        type="button"
        onClick={busy ? onStop : onPlay}
        disabled={!busy && !canPlay}
        title={isLoading ? "Loading guitar sound (click to cancel)" : undefined}
        className="w-24 rounded-md bg-teal-600 py-2 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isLoading ? "Loading…" : isPlaying ? "■ Stop" : "▶ Play"}
      </button>

      <div role="radiogroup" aria-label="Playback mode" className="flex overflow-hidden rounded-md border border-stone-300">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={mode === m.value}
            onClick={() => onModeChange(m.value)}
            className={`px-3 py-1.5 text-sm font-medium ${
              mode === m.value ? "bg-teal-600 text-white" : "bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-3 text-sm text-stone-700">
        BPM
        <input
          type="range"
          min={BPM_MIN}
          max={BPM_MAX}
          value={bpm}
          onChange={(e) => onBpmChange(Number(e.target.value))}
          className="w-48 accent-teal-600"
        />
        <span className="w-8 font-mono font-semibold">{bpm}</span>
      </label>
      {notice && <p className="text-sm text-stone-500">{notice}</p>}
    </div>
  );
}
