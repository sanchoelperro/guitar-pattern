import { describe, expect, it } from "vitest";
import { GUITAR_SAMPLES, nearestSample } from "@/lib/guitarSamples";

describe("guitar sample table", () => {
  it("table covers E2..B4 in ascending order", () => {
    expect(GUITAR_SAMPLES.map((s) => s.midi)).toEqual([40, 42, 44, 45, 47, 49, 50, 52, 54, 55, 57, 59, 61, 63, 64, 66, 68, 69, 71]);
    expect(GUITAR_SAMPLES[0].url).toBe("/samples/guitar-nylon/E2.mp3");
  });
});

describe("nearestSample", () => {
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
});
