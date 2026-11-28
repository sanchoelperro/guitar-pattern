// Web Audio sound generation: the session output (with a small room
// reverb), the metronome click, and a simple plucked tone used as a fallback
// when the guitar recordings can't load (see lib/guitarSampler.ts).
// Every sound is booked at an exact `time` on the AudioContext clock
// (see lib/scheduler.ts for why).

const PLUCK_GAIN = 0.18; // per note; six simultaneous notes stay below 1.0
const PLUCK_ATTACK = 0.005; // seconds; a near-instant attack sounds plucked
const PLUCK_DECAY = 1.4; // seconds until the note has died away

const CLICK_FREQUENCY = 1000; // Hz
const ACCENT_FREQUENCY = 1500; // Hz, higher pitch marks count 1
const CLICK_GAIN = 0.3;
const ACCENT_GAIN = 0.5;
const CLICK_DECAY = 0.03; // seconds

/** Silence floor for exponential ramps (they can't reach exactly 0). */
const SILENT = 0.0001;

/** Reverb: a generated ~1.2 s room, mixed in quietly. */
const REVERB_SECONDS = 1.2;
const REVERB_MIX = 0.15;

/**
 * One play session's output. Notes go to `input` (dry + reverb); clicks go
 * straight to `master`. Everything ends at `master`, so Stop can fade out
 * notes that are ringing or booked, including the reverb tail.
 */
export type Output = { input: GainNode; master: GainNode };

export function createOutput(ctx: AudioContext): Output {
  const master = ctx.createGain();
  // A fast compressor used as a limiter: when several strings and the reverb
  // peak together it turns them down instead of letting the output clip
  // (which sounds like crackling). Quiet playing passes through unchanged.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6; // dB below full scale
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  master.connect(limiter).connect(ctx.destination);

  const input = ctx.createGain();
  input.connect(master); // dry

  const reverb = ctx.createConvolver();
  reverb.buffer = roomImpulseResponse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = REVERB_MIX;
  input.connect(reverb).connect(wet).connect(master);

  return { input, master };
}

/** One impulse response per AudioContext (WeakMap: freed with the context). */
const impulseResponses = new WeakMap<BaseAudioContext, AudioBuffer>();

/**
 * A synthetic room impulse response: stereo noise that dies away
 * exponentially. Convolving with it adds a soft, natural-sounding room
 * without shipping an impulse-response file. Built once per context.
 */
export function roomImpulseResponse(ctx: BaseAudioContext): AudioBuffer {
  const cached = impulseResponses.get(ctx);
  if (cached) return cached;
  const length = Math.floor(ctx.sampleRate * REVERB_SECONDS);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    }
  }
  impulseResponses.set(ctx, buffer);
  return buffer;
}

/** Quick fade-out (avoids a click), then disconnects the session's output. */
export function fadeOutAndDisconnect(ctx: AudioContext, output: Output): void {
  const now = ctx.currentTime;
  const { master } = output;
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(0, now + 0.05);
  setTimeout(() => master.disconnect(), 100);
}

/** Fallback plucked note: triangle wave, fast attack, exponential decay. */
export function playPluck(ctx: AudioContext, output: AudioNode, frequency: number, time: number): void {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;

  envelope.gain.setValueAtTime(SILENT, time);
  envelope.gain.exponentialRampToValueAtTime(PLUCK_GAIN, time + PLUCK_ATTACK);
  envelope.gain.exponentialRampToValueAtTime(SILENT, time + PLUCK_DECAY);

  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + PLUCK_DECAY + 0.05); // nodes are freed after stopping
}

/** A short sine "tick"; accented clicks are higher and louder. */
export function playClick(ctx: AudioContext, output: AudioNode, time: number, accent: boolean): void {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = accent ? ACCENT_FREQUENCY : CLICK_FREQUENCY;

  envelope.gain.setValueAtTime(accent ? ACCENT_GAIN : CLICK_GAIN, time);
  envelope.gain.exponentialRampToValueAtTime(SILENT, time + CLICK_DECAY);

  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + CLICK_DECAY + 0.01);
}
