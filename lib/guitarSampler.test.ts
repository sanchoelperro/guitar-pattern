import { describe, expect, it } from "vitest";
import { leadingSilenceSeconds, retryOnce } from "@/lib/guitarSampler";

describe("leadingSilenceSeconds", () => {
  it("finds the first sound", () => {
    expect(leadingSilenceSeconds(new Float32Array([0, 0, 0, 0.5]), 4)).toBe(0.75);
    expect(leadingSilenceSeconds(new Float32Array([0, -0.2, 0]), 2)).toBe(0.5); // negative counts
    expect(leadingSilenceSeconds(new Float32Array([0.5, 0]), 4)).toBe(0);
    expect(leadingSilenceSeconds(new Float32Array([0, 0.001]), 4)).toBe(0); // all below threshold
  });
});

describe("retryOnce", () => {
  it("uses the first result when it succeeds", async () => {
    let retried = false;
    await expect(retryOnce(Promise.resolve("a"), async () => { retried = true; return "b"; })).resolves.toBe("a");
    expect(retried).toBe(false);
  });

  it("retries once when the first attempt failed", async () => {
    await expect(retryOnce(Promise.reject(new Error("glitch")), async () => "b")).resolves.toBe("b");
  });

  it("rejects when the retry fails too", async () => {
    await expect(retryOnce(Promise.reject(new Error("1")), () => Promise.reject(new Error("2")))).rejects.toThrow("2");
  });
});
