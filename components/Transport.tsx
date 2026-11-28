// Playback controls: Play/Stop, Synth/Click mode, and the BPM slider.
// All values come from the parent; changes are reported via callbacks
// ("controlled" inputs, like a TwoWay binding owned by the ViewModel).

import { BPM_MAX, BPM_MIN } from "@/lib/composition";
import type { PlaybackMode } from "@/types";

type TransportProps = {
  isPlaying: boolean;
  canPlay: boolean;
  onPlay: () => void;
  onStop: () => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  mode: PlaybackMode;
  onModeChange: (mode: PlaybackMode) => void;
};

const MODES: { value: PlaybackMode; label: string }[] = [
  { value: "synth", label: "Synth" },
  { value: "metro", label: "Click" },
];

export default function Transport(props: TransportProps) {
  const { isPlaying, canPlay, onPlay, onStop, bpm, onBpmChange, mode, onModeChange } = props;

  return (
    <div className="flex flex-wrap items-center gap-6 rounded-lg border border-stone-200 bg-white p-4">
      <button
        type="button"
        onClick={isPlaying ? onStop : onPlay}
        disabled={!isPlaying && !canPlay}
        className="w-24 rounded-md bg-teal-600 py-2 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isPlaying ? "■ Stop" : "▶ Play"}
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
    </div>
  );
}
