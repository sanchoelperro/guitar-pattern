import { describe, expect, it } from "vitest";
import { leadingSilenceSeconds } from "@/lib/guitarSampler";

describe("leadingSilenceSeconds", () => {
  it("finds the first sound", () => {
    expect(leadingSilenceSeconds(new Float32Array([0, 0, 0, 0.5]), 4)).toBe(0.75);
    expect(leadingSilenceSeconds(new Float32Array([0, -0.2, 0]), 2)).toBe(0.5); // negative counts
    expect(leadingSilenceSeconds(new Float32Array([0.5, 0]), 4)).toBe(0);
    expect(leadingSilenceSeconds(new Float32Array([0, 0.001]), 4)).toBe(0); // all below threshold
  });
});
