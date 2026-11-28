// Loading and playing the nylon guitar recordings (lib/guitarSamples.ts says
// which file plays which pitch). Like lib/synth.ts, every sound is booked at
// an exact `time` on the AudioContext clock.

import { GUITAR_SAMPLES } from "@/lib/guitarSamples";

/**
 * Overall level per note. The recordings are normalised (peaks near full
 * scale), and up to six strings can ring at once, so this stays well below
 * 1; the limiter in lib/synth.ts catches the rare peaks that still add up.
 */
export const SAMPLE_GAIN = 0.35;
/** Time constant of the damping fade (setTargetAtTime): ~40 ms to silence. */
const DAMP_TIME_CONSTANT = 0.012;
/** After a damp starts, the source is stopped once the fade is inaudible. */
const DAMP_STOP_AFTER = 0.1;

/**
 * Seconds before the first value at or above `threshold`, or 0 if every
 * value is below it. MP3 decoding adds a few tens of ms of silence at the
 * start (encoder padding); skipping it keeps notes on the beat.
 */
export function leadingSilenceSeconds(samples: Float32Array, sampleRate: number, threshold = 0.01): number {
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) >= threshold) return i / sampleRate;
  }
  return 0;
}

/**
 * Downloads every recording as raw bytes, keyed by MIDI note. Needs no
 * AudioContext, so it can run on page load. Rejects if any file fails:
 * playback then uses the fallback tone for everything.
 */
export async function fetchSampleBytes(): Promise<Map<number, ArrayBuffer>> {
  const entries = await Promise.all(
    GUITAR_SAMPLES.map(async (sample) => {
      const response = await fetch(sample.url);
      if (!response.ok) throw new Error(`${sample.url}: HTTP ${response.status}`);
      return [sample.midi, await response.arrayBuffer()] as const;
    }),
  );
  return new Map(entries);
}

/**
 * Awaits `first`; if it failed, tries once more with `retry`. Used for the
 * page-load download: a brief network glitch then doesn't cost the guitar
 * sound for the whole visit.
 */
export async function retryOnce<T>(first: Promise<T>, retry: () => Promise<T>): Promise<T> {
  try {
    return await first;
  } catch {
    return retry();
  }
}

/** A decoded recording plus where its sound actually starts. */
export type Sample = { buffer: AudioBuffer; startOffset: number };

/** Decodes the downloaded bytes for one AudioContext. */
export async function decodeSamples(ctx: BaseAudioContext, bytes: Map<number, ArrayBuffer>): Promise<Map<number, Sample>> {
  const entries = await Promise.all(
    [...bytes].map(async ([midi, data]) => {
      // decodeAudioData takes ownership of (detaches) its input; decode a copy
      // so the bytes stay usable if a new AudioContext is ever created.
      const buffer = await ctx.decodeAudioData(data.slice(0));
      const startOffset = leadingSilenceSeconds(buffer.getChannelData(0), buffer.sampleRate);
      return [midi, { buffer, startOffset }] as const;
    }),
  );
  return new Map(entries);
}

/** A ringing note. `damp` silences it quickly, like a finger touching the string. */
export type Voice = { damp: (time: number) => void };

/** Plays `sample` at `time`, retuned by `playbackRate`, at relative loudness `gain`. */
export function playSample(
  ctx: BaseAudioContext,
  input: AudioNode,
  sample: Sample,
  playbackRate: number,
  time: number,
  gain: number,
): Voice {
  const source = ctx.createBufferSource();
  const envelope = ctx.createGain();
  source.buffer = sample.buffer;
  source.playbackRate.value = playbackRate;
  envelope.gain.value = SAMPLE_GAIN * gain;

  source.connect(envelope).connect(input);
  source.start(time, sample.startOffset); // nodes are freed once playback ends

  let damped = false;
  return {
    damp(dampTime: number) {
      if (damped) return;
      damped = true;
      envelope.gain.setTargetAtTime(0, dampTime, DAMP_TIME_CONSTANT);
      source.stop(dampTime + DAMP_STOP_AFTER);
    },
  };
}
