// Drives the scheduler with a fake clock and fake timers, so timing can be
// checked deterministically without any audio.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createScheduler, LOOKAHEAD_MS } from "@/lib/scheduler";

let clock = 0; // fake AudioContext.currentTime, in seconds

/** Advances the fake audio clock and the JS timers together. */
function runFor(seconds: number) {
  const ticks = Math.round((seconds * 1000) / LOOKAHEAD_MS);
  for (let i = 0; i < ticks; i++) {
    clock += LOOKAHEAD_MS / 1000;
    vi.advanceTimersByTime(LOOKAHEAD_MS);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  clock = 0;
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createScheduler", () => {
  it("books steps at exact, evenly spaced times", () => {
    const times: number[] = [];
    const scheduler = createScheduler({
      now: () => clock,
      getStepDuration: () => 0.25,
      onStep: (_step, time) => times.push(time),
    });
    scheduler.start(0);
    runFor(1);
    scheduler.stop();

    // Booked up to 0.1 s ahead of the 1.0 s clock: 0, 0.25 ... 1.0
    expect(times).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("numbers steps from 0 and stops when told", () => {
    const steps: number[] = [];
    const scheduler = createScheduler({
      now: () => clock,
      getStepDuration: () => 0.25,
      onStep: (step) => steps.push(step),
    });
    scheduler.start(0);
    runFor(0.5);
    scheduler.stop();
    const countAtStop = steps.length;
    runFor(1);
    expect(steps.slice(0, 3)).toEqual([0, 1, 2]);
    expect(steps.length).toBe(countAtStop);
  });

  it("applies tempo changes to the next step", () => {
    let duration = 0.5;
    const times: number[] = [];
    const scheduler = createScheduler({
      now: () => clock,
      getStepDuration: () => duration,
      onStep: (_step, time) => times.push(time),
    });
    scheduler.start(0);
    runFor(0.45); // books 0 and 0.5
    duration = 0.25;
    runFor(0.6);
    scheduler.stop();
    expect(times.slice(0, 4)).toEqual([0, 0.5, 0.75, 1]);
  });

  it("skips ahead after a long pause instead of bursting", () => {
    const times: number[] = [];
    const scheduler = createScheduler({
      now: () => clock,
      getStepDuration: () => 0.25,
      onStep: (_step, time) => times.push(time),
    });
    scheduler.start(0);
    clock = 10; // e.g. the tab was in the background for 10 seconds
    vi.advanceTimersByTime(LOOKAHEAD_MS);
    scheduler.stop();
    // Only the first step plus one step at the new time, not 40 overdue ones
    expect(times).toEqual([0, 10]);
  });
});
