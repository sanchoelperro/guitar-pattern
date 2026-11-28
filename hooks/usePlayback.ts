// Playback controller: Play/Stop, plus the current chord/beat for
// highlighting. Audio objects live in refs (private fields that don't cause
// re-renders); only isPlaying, isLoading, notice and position are React state.
//
// Guitar mode plays real recordings (lib/guitarSampler.ts). They download
// when the composer mounts and are decoded on the first Play (decoding needs
// the AudioContext, which browsers only allow after a click). If they can't
// load, Guitar mode falls back to the simple synth tone for the whole visit.

import { useEffect, useRef, useState } from "react";
import { CHORDS } from "@/lib/chordData";
import { hasAnyChords } from "@/lib/composition";
import { noteGain, noteOffsets, stringsToDamp } from "@/lib/expression";
import { decodeSamples, fetchSampleBytes, playSample, retryOnce, type Sample, type Voice } from "@/lib/guitarSampler";
import { nearestSample } from "@/lib/guitarSamples";
import {
  isAccentSlot,
  isClickSlot,
  needsSamplesBeforeStart,
  positionAt,
  resolveBeatNotes,
  slotDurationSeconds,
  type PlaybackPosition,
  type SoundingNote,
} from "@/lib/playback";
import { createScheduler, type Scheduler } from "@/lib/scheduler";
import { createOutput, fadeOutAndDisconnect, playClick, playPluck, type Output } from "@/lib/synth";
import type { ChordShape, CompositionState, StringNumber } from "@/types";

/** Small delay before the first note so it's never booked in the past. */
const START_DELAY_SECONDS = 0.05;

export const FALLBACK_NOTICE = "Guitar sound couldn't load; using simple tone";

/** Decoded recordings, "failed" once loading has failed, null before the first try. */
type SampleState = Map<number, Sample> | "failed" | null;

export function usePlayback(composition: CompositionState) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [position, setPosition] = useState<PlaybackPosition | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputRef = useRef<Output | null>(null);
  const schedulerRef = useRef<Scheduler | null>(null);
  const highlightTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const sampleBytesRef = useRef<Promise<Map<number, ArrayBuffer>> | null>(null);
  const samplesRef = useRef<SampleState>(null);
  const samplesLoadRef = useRef<Promise<Map<number, Sample> | "failed"> | null>(null);
  // Each load gets an id; Stop (or unmount) bumps it so a load that finishes
  // later knows it was cancelled and doesn't start playback.
  const loadIdRef = useRef(0);
  const loadingRef = useRef(false);

  // The note still ringing on each string, so it can be damped like a real
  // string when it's plucked again or the left hand moves.
  const voicesRef = useRef<Partial<Record<StringNumber, Voice>>>({});
  const lastChordRef = useRef<ChordShape | null>(null);

  // The scheduler runs outside React's render cycle, so it reads the latest
  // composition from this ref. Edits (BPM, pattern, chords) apply live.
  const compositionRef = useRef(composition);
  useEffect(() => {
    compositionRef.current = composition;
  }, [composition]);

  // Start downloading the recordings right away (no AudioContext needed).
  useEffect(() => {
    const bytes = fetchSampleBytes();
    bytes.catch(() => {}); // handled (and retried) when Play loads; avoid an unhandled rejection
    sampleBytesRef.current = bytes;
  }, []);

  function stop() {
    loadIdRef.current++; // cancels a pending start
    loadingRef.current = false;
    setIsLoading(false);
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

  /**
   * Loads the recordings for `ctx`, once: every caller shares the same
   * promise (Guitar mode waits for it; Click mode starts it in the
   * background). The page-load download is retried once if it failed.
   */
  function loadSamples(ctx: AudioContext): Promise<Map<number, Sample> | "failed"> {
    if (samplesLoadRef.current === null) {
      samplesLoadRef.current = (async () => {
        try {
          const bytes = await retryOnce(sampleBytesRef.current ?? fetchSampleBytes(), fetchSampleBytes);
          return await decodeSamples(ctx, bytes);
        } catch {
          return "failed" as const;
        }
      })().then((samples) => {
        if (audioContextRef.current !== ctx) return samples; // context was closed meanwhile
        samplesRef.current = samples;
        if (samples === "failed") setNotice(FALLBACK_NOTICE);
        return samples;
      });
    }
    return samplesLoadRef.current;
  }

  function play() {
    if (schedulerRef.current || loadingRef.current) return; // already playing or loading
    if (!hasAnyChords(compositionRef.current)) return;

    // Created on the first click: browsers only allow audio after a user gesture.
    const ctx = audioContextRef.current ?? new AudioContext();
    audioContextRef.current = ctx;
    void ctx.resume();

    if (!needsSamplesBeforeStart(compositionRef.current.mode, samplesRef.current !== null)) {
      startSession(ctx);
      // Click mode: fetch the recordings in the background (no-op once loaded).
      // Switching to Guitar before they're ready plays the simple tone meanwhile.
      void loadSamples(ctx);
      return;
    }

    // Guitar mode, first Play: wait for the recordings, then start
    // (unless Stop was pressed or every chord was removed meanwhile).
    const loadId = ++loadIdRef.current;
    loadingRef.current = true;
    setIsLoading(true);
    void loadSamples(ctx).then(() => {
      if (loadId !== loadIdRef.current) return; // cancelled (Stop, New composition, unmount)
      loadingRef.current = false;
      setIsLoading(false);
      if (!hasAnyChords(compositionRef.current)) return;
      startSession(ctx);
    });
  }

  /** Plays one beat on the guitar: damping, then each note with its expression. */
  function playGuitarBeat(
    ctx: AudioContext,
    output: Output,
    samples: Map<number, Sample>,
    chord: ChordShape,
    notes: SoundingNote[],
    time: number,
  ) {
    const voices = voicesRef.current;
    if (chord !== lastChordRef.current) {
      // Left hand moves: strings whose fret changes stop ringing.
      for (const stringNumber of stringsToDamp(lastChordRef.current, chord)) {
        voices[stringNumber]?.damp(time);
        delete voices[stringNumber];
      }
      lastChordRef.current = chord;
    }

    const offsets = noteOffsets(notes, Math.random);
    notes.forEach((note, i) => {
      const noteTime = time + offsets[i];
      voices[note.stringNumber]?.damp(noteTime); // re-plucking stops the old note
      const { midi, playbackRate } = nearestSample(note.midi);
      voices[note.stringNumber] = playSample(
        ctx,
        output.input,
        samples.get(midi)!,
        playbackRate,
        noteTime,
        noteGain(note.finger, Math.random),
      );
    });
  }

  function startSession(ctx: AudioContext) {
    const output = createOutput(ctx);
    outputRef.current = output;
    voicesRef.current = {};
    lastChordRef.current = null;

    // Book one step's sound at `time`, and schedule its UI highlight.
    function onStep(step: number, time: number) {
      const { sections, mode } = compositionRef.current;
      const pos = positionAt(step, sections);
      if (pos === null) return; // every section was emptied while playing

      const section = sections[pos.sectionIndex];
      if (mode === "synth") {
        const chord = CHORDS[section.progression[pos.chordIndex]];
        const notes = resolveBeatNotes(chord, section.pattern[pos.beatIndex]);
        const samples = samplesRef.current;
        if (samples instanceof Map) {
          playGuitarBeat(ctx, output, samples, chord, notes, time);
        } else {
          for (const note of notes) playPluck(ctx, output.input, note.frequency, time);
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
  // Everything is reset, not just closed: in development, Fast Refresh runs
  // this cleanup but keeps the refs and state, and Play must still work after.
  useEffect(() => {
    const timers = highlightTimersRef.current;
    const loadId = loadIdRef;
    return () => {
      loadId.current++; // a load still in flight must not start playback
      loadingRef.current = false;
      schedulerRef.current?.stop();
      schedulerRef.current = null;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      void audioContextRef.current?.close();
      audioContextRef.current = null;
      outputRef.current = null;
      samplesRef.current = null; // decoded for the closed context
      samplesLoadRef.current = null;
      setIsPlaying(false);
      setIsLoading(false);
      setPosition(null);
    };
  }, []);

  return { isPlaying, isLoading, notice, position, play, stop };
}
