// Playback controller: Play/Stop, plus the current chord/beat for
// highlighting. Audio objects live in refs (private fields that don't cause
// re-renders); only isPlaying and position are React state.

import { useEffect, useRef, useState } from "react";
import { CHORDS } from "@/lib/chordData";
import { hasAnyChords } from "@/lib/composition";
import {
  isAccentSlot,
  isClickSlot,
  positionAt,
  resolveBeatNotes,
  slotDurationSeconds,
  type PlaybackPosition,
} from "@/lib/playback";
import { createScheduler, type Scheduler } from "@/lib/scheduler";
import { createOutput, fadeOutAndDisconnect, playClick, playPluck, type Output } from "@/lib/synth";
import type { CompositionState } from "@/types";

/** Small delay before the first note so it's never booked in the past. */
const START_DELAY_SECONDS = 0.05;

export function usePlayback(composition: CompositionState) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState<PlaybackPosition | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputRef = useRef<Output | null>(null);
  const schedulerRef = useRef<Scheduler | null>(null);
  const highlightTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // The scheduler runs outside React's render cycle, so it reads the latest
  // composition from this ref. Edits (BPM, pattern, chords) apply live.
  const compositionRef = useRef(composition);
  useEffect(() => {
    compositionRef.current = composition;
  }, [composition]);

  function stop() {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    for (const id of highlightTimersRef.current) clearTimeout(id);
    highlightTimersRef.current.clear();
    if (audioContextRef.current && outputRef.current) {
      fadeOutAndDisconnect(audioContextRef.current, outputRef.current);
    }
    outputRef.current = null;
    setIsPlaying(false);
    setPosition(null);
  }

  function play() {
    if (schedulerRef.current) return; // already playing
    if (!hasAnyChords(compositionRef.current)) return;

    // Created on the first click: browsers only allow audio after a user gesture.
    const ctx = audioContextRef.current ?? new AudioContext();
    audioContextRef.current = ctx;
    void ctx.resume();
    const output = createOutput(ctx);
    outputRef.current = output;

    // Book one step's sound at `time`, and schedule its UI highlight.
    function onStep(step: number, time: number) {
      const { sections, mode } = compositionRef.current;
      const pos = positionAt(step, sections);
      if (pos === null) return; // every section was emptied while playing

      const section = sections[pos.sectionIndex];
      if (mode === "synth") {
        const chord = CHORDS[section.progression[pos.chordIndex]];
        for (const note of resolveBeatNotes(chord, section.pattern[pos.beatIndex])) {
          playPluck(ctx, output.input, note.frequency, time);
        }
      } else if (isClickSlot(pos.beatIndex)) {
        playClick(ctx, output.master, time, isAccentSlot(pos.beatIndex));
      }

      // The sound is booked ahead of time; delay the highlight to match it.
      const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
      const id = setTimeout(() => {
        highlightTimersRef.current.delete(id);
        setPosition(pos);
      }, delayMs);
      highlightTimersRef.current.add(id);
    }

    const scheduler = createScheduler({
      now: () => ctx.currentTime,
      getStepDuration: () => slotDurationSeconds(compositionRef.current.bpm),
      onStep,
    });
    schedulerRef.current = scheduler;
    scheduler.start(ctx.currentTime + START_DELAY_SECONDS);
    setIsPlaying(true);
  }

  // Like Dispose(): when the composer unmounts, stop timers and free the
  // audio device. The empty [] means "run setup once, clean up once".
  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      schedulerRef.current?.stop();
      for (const id of timers) clearTimeout(id);
      void audioContextRef.current?.close();
    };
  }, []);

  return { isPlaying, position, play, stop };
}
