// Which recording plays a given pitch. Pure data and math, no Web Audio.
//
// We have one recording every 1-2 semitones (public/samples/guitar-nylon,
// see CREDITS.md there). Any pitch plays the nearest recording, sped up or
// slowed down: playing a buffer at rate r shifts its pitch by 12*log2(r)
// semitones, so a shift of n semitones needs rate 2^(n/12).

/** Recordings bundled in public/, as [MIDI note, file name]. Ascending. */
const FILES: readonly [number, string][] = [
  [40, "E2"], [42, "Fs2"], [44, "Gs2"], [45, "A2"], [47, "B2"],
  [49, "Cs3"], [50, "D3"], [52, "E3"], [54, "Fs3"], [55, "G3"],
  [57, "A3"], [59, "B3"], [61, "Cs4"], [63, "Ds4"], [64, "E4"],
  [66, "Fs4"], [68, "Gs4"], [69, "A4"], [71, "B4"],
];

export type GuitarSample = { midi: number; url: string };

export const GUITAR_SAMPLES: readonly GuitarSample[] = FILES.map(([midi, name]) => ({
  midi,
  url: `/samples/guitar-nylon/${name}.mp3`,
}));

/**
 * The recording to use for `midi` and the playback rate that tunes it.
 * Ties go to the lower recording. Pitches outside the table use the edge
 * recording (stretched further, which sounds less natural but never fails).
 */
export function nearestSample(midi: number): GuitarSample & { playbackRate: number } {
  let best = GUITAR_SAMPLES[0];
  for (const sample of GUITAR_SAMPLES) {
    // Strictly closer only, so on a tie the earlier (lower) sample wins.
    if (Math.abs(sample.midi - midi) < Math.abs(best.midi - midi)) best = sample;
  }
  return { ...best, playbackRate: Math.pow(2, (midi - best.midi) / 12) };
}
