# Real Classical Guitar Sound Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the triangle-wave pluck with real nylon-guitar recordings,
played like a guitarist: strings ring until re-plucked or re-fretted,
p is stronger than i/m/a, beats are slightly spread, and there's a subtle room.

**Architecture:** Pure lookup and expression rules live in `lib/` and are
unit-tested. `lib/guitarSampler.ts` loads and plays AudioBuffers.
`hooks/usePlayback.ts` keeps one ringing voice per string in a ref. The
scheduler and the saved data shape are untouched.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Web Audio API,
Vitest 5.

**Spec:** `docs/superpowers/specs/2026-11-28-real-guitar-sound-design.md`

## Global Constraints

- No new npm dependencies. Plain Web Audio only, and no audio loaded from third-party servers at runtime.
- `lib/scheduler.ts` is not modified. Never use setInterval for note timing.
- The saved shape is unchanged: the mode value stays `"synth"` and `SAVE_VERSION` stays 2.
- Samples come from nbrosowsky/tonejs-instruments, commit `622c2f1c32c8cfce4158ddc3eb26e518ddef37e5`, `samples/guitar-nylon/*.mp3`.
- Credit (screen only, not printed): "Guitar samples: quartertone (Freesound), CC BY 4.0, via tonejs-instruments".
- Fallback message: "Guitar sound couldn't load; using simple tone".
- Every task: `npm test`, `npm run lint` and `npm run build` must pass before committing.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Comments explain anything non-obvious, as elsewhere in `lib/`.

## Review Focus

1. **MP3 encoder padding:** decoded MP3s start with a few tens of ms of silence. Without trimming, guitar notes land late against the beat highlight and feel sluggish. This is pinned by the `leadingSilenceSeconds` tests (Task 4), and the trimmed offset is used as the start offset.
2. **Stop pressed during "Loading…":** playback must not start when decoding finishes. This is a manual check in Task 5.
3. **Play clicked twice quickly while loading:** only one session may start. This is a manual check in Task 5.
4. **Pitches between two recordings or outside the table:** G4 (67) is equally far from Fs4 and Gs4, and future chords may go below E2 or above B4. Lookup must stay deterministic and clamp to the edge recordings. This is pinned in Task 1.
5. **Chord change to a voicing that mutes a ringing string** (C → D mutes string 5): that string must be damped, not left ringing. This is pinned by the `stringsToDamp` tests (Task 3).

---

### Task 1: Sample files, credits and note lookup

**Files:**
- Create: `public/samples/guitar-nylon/*.mp3` (19 files), `public/samples/guitar-nylon/CREDITS.md`
- Create: `lib/guitarSamples.ts`, `lib/guitarSamples.test.ts`
- Modify: `app/page.tsx` (credit footer)

**Interfaces:**
- Produces: `GUITAR_SAMPLES: readonly { midi: number; url: string }[]` (ascending midi), and
  `nearestSample(midi: number): { midi: number; url: string; playbackRate: number }`

- [ ] **Step 1: Download the files** into `public/samples/guitar-nylon/`:
  E2 Fs2 Gs2 A2 B2 Cs3 D3 E3 Fs3 G3 A3 B3 Cs4 Ds4 E4 Fs4 Gs4 A4 B4
  (MIDI 40 42 44 45 47 49 50 52 54 55 57 59 61 63 64 66 68 69 71), from
  `https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/samples/guitar-nylon/<Name>.mp3`.
  Check: 19 files, each 60–130 KB (`ls -l`).
- [ ] **Step 2: Write `CREDITS.md`:** the recordings are by quartertone,
  "ClassicalGuitar-multisampled" (https://freesound.org/people/quartertone/packs/11573/),
  CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). They were edited
  (trimmed, volume-matched, denoised) by nbrosowsky/tonejs-instruments, which
  labels them CC BY 3.0, at the pinned commit. Include the list of files used.
- [ ] **Step 3: Write the failing tests** in `lib/guitarSamples.test.ts`:

```ts
it("table covers E2..B4 in ascending order", () => {
  expect(GUITAR_SAMPLES.map((s) => s.midi)).toEqual([40,42,44,45,47,49,50,52,54,55,57,59,61,63,64,66,68,69,71]);
  expect(GUITAR_SAMPLES[0].url).toBe("/samples/guitar-nylon/E2.mp3");
});
it("exact match plays at rate 1", () => {
  expect(nearestSample(45)).toEqual({ midi: 45, url: "/samples/guitar-nylon/A2.mp3", playbackRate: 1 });
});
it("a tie picks the lower recording and shifts up", () => {
  const s = nearestSample(67); // between Fs4 (66) and Gs4 (68)
  expect(s.midi).toBe(66);
  expect(s.playbackRate).toBeCloseTo(Math.pow(2, 1 / 12), 10);
});
it("every chord pitch (40..67) is within one semitone", () => {
  for (let m = 40; m <= 67; m++) expect(Math.abs(m - nearestSample(m).midi)).toBeLessThanOrEqual(1);
});
it("out of range clamps to the edge recording", () => {
  expect(nearestSample(38).midi).toBe(40);
  expect(nearestSample(38).playbackRate).toBeCloseTo(Math.pow(2, -2 / 12), 10);
  expect(nearestSample(74).midi).toBe(71);
});
```

- [ ] **Step 4:** Run `npx vitest run lib/guitarSamples.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 5: Implement `lib/guitarSamples.ts`.** Use `playbackRate = 2^((midi - sample.midi) / 12)`. Ties go to the lower sample.
- [ ] **Step 6:** Run the same command. Expected: PASS.
- [ ] **Step 7: Add the credit footer** in `app/page.tsx`, after `<ComposerLoader />`: a `<footer className="text-xs text-stone-500 print:hidden">` with the exact credit text from Global Constraints. Link "quartertone (Freesound)" to the pack URL and "CC BY 4.0" to the licence.
- [ ] **Step 8:** Run test, lint and build, then commit: "Add nylon guitar samples, credits and note lookup".

### Task 2: Sounding notes carry MIDI and finger

**Files:**
- Modify: `lib/playback.ts` (`SoundingNote`, `resolveBeatNotes`), `lib/playback.test.ts`

**Interfaces:**
- Produces: `type SoundingNote = { stringNumber: StringNumber; frequency: number; midi: number; finger: RightHandFinger }`.
  `finger` is the finger from the beat; for p moved to the root it stays `"p"`.
  `midi = fretToMidi(stringNumber, fret)`.

- [ ] **Step 1: Update and extend the tests.** Existing `resolveBeatNotes` expectations gain `midi` and `finger`. Add:

```ts
it("notes carry midi and finger", () => {
  expect(resolveBeatNotes(CHORDS.C, [{ stringNumber: 5, finger: "p" }, { stringNumber: 2, finger: "m" }]))
    .toEqual([
      { stringNumber: 5, frequency: fretToFrequency(5, 3), midi: 48, finger: "p" },
      { stringNumber: 2, frequency: fretToFrequency(2, 1), midi: 60, finger: "m" },
    ]);
});
it("thumb moved to the root keeps finger p and the root's midi", () => {
  expect(resolveBeatNotes(CHORDS.D, [{ stringNumber: 6, finger: "p" }])[0]).toMatchObject({ stringNumber: 4, midi: 50, finger: "p" });
});
```

- [ ] **Step 2:** Run `npx vitest run lib/playback.test.ts`. Expected: FAIL on the missing fields.
- [ ] **Step 3: Implement** the new fields in `resolveBeatNotes`.
- [ ] **Step 4:** Run the tests. Expected: PASS. `npm run build` also passes, because `usePlayback` only reads `frequency`.
- [ ] **Step 5:** Commit: "Sounding notes carry MIDI note and right-hand finger".

### Task 3: Expression rules

**Files:**
- Create: `lib/expression.ts`, `lib/expression.test.ts`

**Interfaces:**
- Consumes: `SoundingNote` (Task 2), `ChordShape`, `stringNumberToIndex`.
- Produces:
  - `noteGain(finger: RightHandFinger, random: () => number): number`: the base is 1.0 for p and 0.75 for i/m/a, multiplied by `1 + (random() * 2 - 1) * 0.08`.
  - `noteOffsets(notes: SoundingNote[], random: () => number): number[]`: seconds, in the same order as `notes`. The lowest string (highest string number) plays first; each next string adds `STRUM_STEP_SECONDS = 0.008`, plus `random() * 0.002` jitter.
  - `stringsToDamp(prev: ChordShape | null, next: ChordShape): StringNumber[]`: strings whose fret differs, including becoming muted or unmuted, ordered 6 → 1. `prev === null` gives `[]`.

- [ ] **Step 1: Write the failing tests:**

```ts
const zero = () => 0, half = () => 0.5, one = () => 1;
it("p is stronger than i/m/a", () => {
  expect(noteGain("p", half)).toBeCloseTo(1.0); expect(noteGain("i", half)).toBeCloseTo(0.75);
  expect(noteGain("p", zero)).toBeCloseTo(0.92); expect(noteGain("p", one)).toBeCloseTo(1.08);
});
const n = (stringNumber: StringNumber) => ({ stringNumber, frequency: 0, midi: 0, finger: "i" as const });
it("spreads a beat low to high", () => {
  expect(noteOffsets([n(1), n(6)], zero)).toEqual([0.008, 0]);
  expect(noteOffsets([n(3), n(2), n(1)], zero).map((x) => +x.toFixed(4))).toEqual([0, 0.008, 0.016]);
  expect(noteOffsets([n(4)], one)).toEqual([0.002]);
  expect(noteOffsets([], zero)).toEqual([]);
});
it("damps strings whose fret changes", () => {
  expect(stringsToDamp(null, CHORDS.C)).toEqual([]);
  expect(stringsToDamp(CHORDS.C, CHORDS.C)).toEqual([]);
  expect(stringsToDamp(CHORDS.C, CHORDS.G)).toEqual([6, 5, 4, 2, 1]);
  expect(stringsToDamp(CHORDS.Am, CHORDS.E)).toEqual([6, 5, 3, 2]);
  expect(stringsToDamp(CHORDS.C, CHORDS.D)).toEqual([5, 4, 3, 2, 1]); // string 5 becomes muted
});
```

- [ ] **Step 2:** Run `npx vitest run lib/expression.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `lib/expression.ts`.** Export the constants (`THUMB_GAIN`, `FINGER_GAIN`, `GAIN_VARIATION`, `STRUM_STEP_SECONDS`, `STRUM_JITTER_SECONDS`) so tuning happens in one place.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "Add expression rules: finger dynamics, beat spread, string damping".

### Task 4: Sampler and reverb

**Files:**
- Create: `lib/guitarSampler.ts`, `lib/guitarSampler.test.ts` (pure helper only)
- Modify: `lib/synth.ts` (`createOutput`, `fadeOutAndDisconnect`)

**Interfaces:**
- Consumes: `GUITAR_SAMPLES` (Task 1).
- Produces:
  - `leadingSilenceSeconds(samples: Float32Array, sampleRate: number, threshold = 0.01): number`: the time of the first `|x| >= threshold`, or 0 if every value is below it.
  - `fetchSampleBytes(): Promise<Map<number, ArrayBuffer>>`: keyed by midi. It rejects if any file fails (`!response.ok` counts as a failure).
  - `type Sample = { buffer: AudioBuffer; startOffset: number }`
  - `decodeSamples(ctx: BaseAudioContext, bytes: Map<number, ArrayBuffer>): Promise<Map<number, Sample>>`: decode `bytes.slice(0)`, because decodeAudioData detaches its input. `startOffset` comes from `leadingSilenceSeconds` on channel 0.
  - `type Voice = { damp: (time: number) => void }`
  - `playSample(ctx, input: AudioNode, sample: Sample, playbackRate: number, time: number, gain: number): Voice`: an AudioBufferSourceNode through a GainNode, starting with `start(time, sample.startOffset)`. The overall level is `SAMPLE_GAIN = 0.5` × `gain`. `damp(t)` calls `gain.setTargetAtTime(0, t, 0.012)` and `stop(t + 0.1)`.
  - `type Output = { input: GainNode; master: GainNode }`. `createOutput(ctx): Output` connects `input` to `master` dry, and also through a ConvolverNode with a generated impulse response (decaying stereo noise, about 1.2 s) and a wet gain of about 0.15 into `master`. `master` connects to the destination. `fadeOutAndDisconnect(ctx, output: Output)` fades and disconnects `master`, so the reverb tail stops too. Notes connect to `input`; clicks connect to `master` (no reverb).

- [ ] **Step 1: Write the failing tests:**

```ts
it("finds the first sound", () => {
  expect(leadingSilenceSeconds(new Float32Array([0, 0, 0, 0.5]), 4)).toBe(0.75);
  expect(leadingSilenceSeconds(new Float32Array([0, -0.2, 0]), 2)).toBe(0.5); // negative counts
  expect(leadingSilenceSeconds(new Float32Array([0.5, 0]), 4)).toBe(0);
  expect(leadingSilenceSeconds(new Float32Array([0, 0.001]), 4)).toBe(0); // all below threshold
});
```

- [ ] **Step 2:** Run `npx vitest run lib/guitarSampler.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `lib/guitarSampler.ts`,** then the `Output` change in `lib/synth.ts`. Update the `usePlayback` call sites so they compile: `playPluck` and `playClick` take `output.input` or `output.master`, and the behaviour is otherwise unchanged.
- [ ] **Step 4:** Run test, lint and build. Expected: all pass.
- [ ] **Step 5:** Commit: "Add sample loader/player and room reverb".

### Task 5: Wire guitar playback into the app

**Files:**
- Modify: `hooks/usePlayback.ts`, `components/Transport.tsx`, `components/Composer.tsx`

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: `usePlayback` returns `{ isPlaying, isLoading, notice, position, play, stop }` (`notice: string | null`). `Transport` gains the props `isLoading: boolean` and `notice: string | null`.

- [ ] **Step 1: Prefetch.** A mount effect stores `fetchSampleBytes()` in a ref as a promise. Attach a `.catch` so an early failure isn't an unhandled rejection.
- [ ] **Step 2: Load on the first Play,** in any mode, so switching to Guitar mid-play works. `play()` creates or resumes the context synchronously, as today. If samples aren't decoded or failed yet, it sets `isLoading`, awaits the fetch and decode, and caches the result in a ref for the context's lifetime. On failure it marks the samples as failed and sets `notice` to the exact fallback message, then starts.
  - A `loadingRef` guard makes Play during loading a no-op.
  - `stop()` during loading clears the guard and cancels the pending start (check after the await).
- [ ] **Step 3: Guitar steps.** In `onStep` (synth mode, samples ready), if the chord differs from `lastChordRef`, damp `stringsToDamp(lastChord, chord)` at `time` and clear those slots. Then, for each resolved note:
  - `t = time + offsets[i]`;
  - damp `voices[string]` at `t`;
  - set `voices[string] = playSample(ctx, output.input, bank.get(s.midi)!, s.playbackRate, t, noteGain(note.finger, Math.random))`, where `s = nearestSample(note.midi)`.

  When the samples have failed, use today's `playPluck` path unchanged. Reset `voices` (`Partial<Record<StringNumber, Voice>>`) and `lastChordRef` on every Play.
- [ ] **Step 4: Update Transport.**
  - The label "Synth" becomes "Guitar". The header comment changes too.
  - The Play button shows "Loading…" and is disabled while `isLoading`, except that Stop stays clickable: while loading, the button shows "■ Stop" and calls `onStop`, if that's simpler. Builder's call; Stop must cancel the load.
  - `notice` renders as a small stone-500 line.
  - In Composer, pass the new props through.
- [ ] **Step 5: Verify.** Run test, lint and build, then `npm run dev` and check in a browser:
  - the first Play shows Loading, then a guitar sound;
  - a second Play is instant;
  - Stop during Loading never starts playback;
  - a double-click on Play starts one session;
  - C → D audibly damps string 5;
  - Click mode is unchanged;
  - renaming `public/samples/guitar-nylon/E2.mp3` temporarily shows the fallback notice and the simple tone. Rename it back afterwards.
- [ ] **Step 6:** Commit: "Play real nylon guitar samples with string damping and expression".

### Task 6: Docs and listening checkpoint

**Files:**
- Modify: `CLAUDE.md` (Playback model, Structure), `GUITAR_APP_PROJECT_CONTEXT.md`

- [ ] **Step 1: Update the docs.**
  - Describe sample playback: the source and licence, `lib/guitarSamples.ts`, `lib/expression.ts`, `lib/guitarSampler.ts`, the per-string voices and damping rule, the fallback, reverb on notes only, and the "Guitar" label over the stored `"synth"` value.
  - Change `lib/synth.ts`'s description to "click, output/reverb, fallback tone".
- [ ] **Step 2:** Run test, lint and build. Commit: "Document real guitar playback".
- [ ] **Step 3: Listening checkpoint.** Stop and ask the user to listen at about 60 and 120 BPM with a few presets. Tune the constants in `lib/expression.ts`, `SAMPLE_GAIN` and the reverb mix from their feedback, and commit each tuning round. Don't push until the user asks.
