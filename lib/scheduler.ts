// Look-ahead scheduler ("A Tale of Two Clocks" technique).
//
// A JavaScript timer is imprecise (it fires late when the page is busy), but
// the audio clock is exact. So a timer wakes every LOOKAHEAD_MS and books
// every step that falls within the next SCHEDULE_AHEAD_SECONDS at its exact
// audio-clock time. Late timer wake-ups therefore don't make notes late.
//
// This file knows nothing about audio: `now` supplies the clock and `onStep`
// does the work, which keeps it testable with a fake clock.

/** How often the timer wakes up. */
export const LOOKAHEAD_MS = 25;
/** How far ahead each wake-up books steps. Must exceed LOOKAHEAD_MS. */
export const SCHEDULE_AHEAD_SECONDS = 0.1;

export type SchedulerOptions = {
  /** Current time in seconds on the precise clock (AudioContext.currentTime). */
  now: () => number;
  /** Length of one step in seconds; read every step, so tempo changes apply live. */
  getStepDuration: () => number;
  /** Called once per step, slightly ahead of `time`, to book its sound. */
  onStep: (step: number, time: number) => void;
};

export type Scheduler = {
  start: (startTime: number) => void;
  stop: () => void;
};

export function createScheduler(options: SchedulerOptions): Scheduler {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let step = 0;
  let firstStepTime = 0;
  let lastStepTime = 0;

  function tick() {
    const now = options.now();

    for (;;) {
      // Computed just before booking, so a tempo change affects the very
      // next step that hasn't been booked yet.
      let time = step === 0 ? firstStepTime : lastStepTime + options.getStepDuration();

      // If the timer was paused for a long time (e.g. a background tab), jump
      // forward instead of firing a burst of overdue steps all at once.
      if (time < now) time = now;

      if (time >= now + SCHEDULE_AHEAD_SECONDS) break;
      options.onStep(step, time);
      lastStepTime = time;
      step++;
    }
    timerId = setTimeout(tick, LOOKAHEAD_MS);
  }

  function stop() {
    if (timerId !== null) clearTimeout(timerId);
    timerId = null;
  }

  function start(startTime: number) {
    stop();
    step = 0;
    firstStepTime = startTime;
    tick();
  }

  return { start, stop };
}
