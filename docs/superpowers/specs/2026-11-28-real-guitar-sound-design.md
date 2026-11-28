# Real classical guitar sound — design

Date: 2026-11-28. Status: approved by the user 2026-11-28.

## Intent

Playback should sound like a real classical (nylon-string) guitar. Today
every note is a triangle-wave oscillator with a 1.4 s fade (`playPluck` in
`lib/synth.ts`), which sounds electronic. The user wants the app to sound
like the real instrument, not a "better synth".

## Goals

- Notes in Synth mode are played from real recordings of a nylon-string
  classical guitar.
- Playing feels like a guitarist, not a sequencer:
  - a string rings until it is plucked again (then it is damped) or until
    the left hand changes its fret on a chord change;
  - the thumb (p) sounds a little stronger than i/m/a;
  - notes in the same beat are spread by a few milliseconds, low to high;
  - slight random variation in loudness so repeats don't sound machine-made;
  - a subtle room reverb so the sound isn't bone dry.
- The recordings' licence is honoured with a visible credit.

## Non-goals

- Separate loudness layers per note (the chosen sample set has one).
- Different timbre for the same pitch on different strings.
- User-facing tone/reverb/humanize controls.
- New chords, higher positions, or any change to patterns, timing or export.

## Anti-goals (failure even if it "works")

- Timing gets worse: loading or decoding must never delay or drop booked
  notes. The look-ahead scheduler (`lib/scheduler.ts`) is unchanged.
- Saved compositions break: the saved shape does not change, so no
  `SAVE_VERSION` bump.
- A new runtime dependency (Tone.js etc.), or loading audio from a third-party
  server at play time.
- Unlicensed or uncredited audio in the repo.

## Constraints

- Fully client-side, deployed as a static Next.js 16 site on Vercel.
  Plain Web Audio API only.
- Project conventions from `CLAUDE.md`: pure logic in `lib/` with Vitest
  tests, thin components, audio objects in refs, timing on
  `AudioContext.currentTime` only.
- Our chord library needs pitches MIDI 40 (E2, open string 6) to MIDI 67
  (G4, string 1 fret 3).

## Approaches considered

1. **Real recordings (chosen).** Sample-based playback: pick the nearest
   recording and pitch it via `playbackRate`. The only option that sounds
   like the real instrument. Cost: about 1.8 MB of audio (19 MP3s of ~75–125 KB) and a short
   first load.
2. **Physical modelling (Karplus-Strong + body filter).** No files and
   instant, but still recognisably synthetic. It doesn't meet the goal.
3. **Soundfont streamed from a CDN at play time.** Rejected: depends on
   someone else's server and fails offline.

Sample source, decided with the user: the cleaned-up `guitar-nylon` set from
[nbrosowsky/tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments)
(29 trimmed, volume-matched MP3s, one loudness layer). It derives from
quartertone's "ClassicalGuitar-multisampled" Freesound pack (Yamaha Eterna,
CC BY 4.0, https://freesound.org/people/quartertone/packs/11573/). The repo
labels its samples CC BY 3.0. We credit the upstream CC BY 4.0 source and
note that the files were edited by tonejs-instruments. The alternative,
processing the original multi-layer WAVs ourselves, was set aside as several
times the work. It can be swapped in later behind the same lookup.

## Design

### Audio files

- Copy the MP3s for E2 up to B4 from the repo's `samples/guitar-nylon/`
  (E2 Fs2 Gs2 A2 B2 Cs3 D3 E3 Fs3 G3 A3 B3 Cs4 Ds4 E4 Fs4 Gs4 A4 B4, 19
  files) into `public/samples/guitar-nylon/`, keeping their names. Pin the
  commit hash they came from.
- Add `public/samples/guitar-nylon/CREDITS.md` with the source, author,
  licence, links and "edited by tonejs-instruments".
- Every needed pitch is at most 1 semitone from a recording.

### Pure logic (tested)

- `lib/guitarSamples.ts`: the sample table (MIDI note → file URL) and
  `nearestSample(midi)` → `{ url, playbackRate }`, where
  `playbackRate = 2^((midi - sampleMidi) / 12)`.
- `lib/playback.ts`: `SoundingNote` gains `midi` (from `fretToMidi`) and
  `finger` (the right-hand finger, including the p-moved-to-root case).
  `frequency` stays for the fallback tone.
- `lib/expression.ts` (new): `noteGain(finger, random)` (p ≈ 1.0, i/m/a ≈ 0.75,
  ±8 % random variation), `noteOffsets(notes, random)` (seconds per note,
  about 8 ms per string from the lowest string up, small jitter), and
  `stringsToDamp(prevChord, nextChord)` (strings whose fret changes between
  chords, including becoming muted). `random` is passed in so tests are
  deterministic.

### Sound layer

- `lib/guitarSampler.ts`:
  - `fetchSampleBytes()` downloads all files as ArrayBuffers.
  - `decodeSamples(ctx, bytes)` → map of AudioBuffers.
  - `playSample(ctx, output, buffer, rate, time, gain)` returns a voice
    handle with `damp(time)`, a ~40 ms gain ramp to silence, then stop.
- `lib/synth.ts` keeps the click and `createOutput`. `playPluck` stays as the
  fallback if samples fail to load. `createOutput` gains a small reverb
  send: a ConvolverNode with a generated impulse response (decaying noise,
  ~1.2 s, low mix). No impulse-response file.

### Wiring (`hooks/usePlayback.ts`)

- Prefetch the sample bytes when the Composer mounts (no AudioContext needed).
  Decode them on the first Play, inside the user gesture. While decoding, the
  Play button shows "Loading…" and playback starts once decoding finishes.
  Later plays are instant.
- A ref holds the ringing voice per string (6 slots). In each step:
  - on a chord change, damp `stringsToDamp(prev, next)` at the step time;
  - for each note, damp that string's current voice at its pluck time, then
    play the new sample with `noteGain` and `noteOffsets`.
- Stop fades the whole output as today.
- If fetching or decoding fails, fall back to `playPluck` and show a short,
  non-blocking note ("Guitar sound couldn't load; using simple tone").

### UI

- The mode button label "Synth" becomes "Guitar". The stored value stays
  `"synth"`.
- A small screen-only credit line under the editor, e.g. "Guitar samples:
  quartertone (Freesound), CC BY 4.0, via tonejs-instruments". It is
  `print:hidden`, so it is not on the PDF.

### Docs

- Update `CLAUDE.md` (Playback model, Structure) and
  `GUITAR_APP_PROJECT_CONTEXT.md` to describe sample playback, string
  damping and the credits.

## Edge cases (designer's calls)

- If Play is pressed before the prefetch finishes, "Loading…" also covers the
  wait for the download. The simple tone is used only if a download fails.
- If any sample file fails, the whole session uses the simple tone. Samples
  and the simple tone are never mixed.
- The fallback tone behaves exactly as today: no damping and no expression.
- Chord-change damping also applies at section boundaries and when the loop
  wraps around.
- The ringing-voice slots reset on every Play.
- Stop fades out the reverb tail along with everything else, as it does today.
- Tuning ends with a listening checkpoint: the user listens and approves
  before the values are final.

## Left to the builder

- Exact gain, spread, jitter, damp and reverb values. Tune by ear, within the
  ranges above.
- How the Loading/fallback state is passed from the hook to `Transport`.
- Test cases beyond the pure functions listed above.
