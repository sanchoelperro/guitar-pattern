// Web Audio sound generation: a plucked-string tone and a metronome click.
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

/**
 * Creates a master volume node for one play session. Everything is routed
 * through it so Stop can fade out notes that are already ringing or booked.
 */
export function createOutput(ctx: AudioContext): GainNode {
  const output = ctx.createGain();
  output.connect(ctx.destination);
  return output;
}

/** Quick fade-out (avoids a click), then disconnects the session's output. */
export function fadeOutAndDisconnect(ctx: AudioContext, output: GainNode): void {
  const now = ctx.currentTime;
  output.gain.setValueAtTime(output.gain.value, now);
  output.gain.linearRampToValueAtTime(0, now + 0.05);
  setTimeout(() => output.disconnect(), 100);
}

/** A plucked note: triangle wave, fast attack, exponential decay. */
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
