import { describe, expect, it } from "vitest";
import { roomImpulseResponse } from "@/lib/synth";

/** Just enough of an AudioContext for building a buffer, counting calls. */
function fakeContext() {
  const ctx = {
    sampleRate: 100,
    created: 0,
    createBuffer(channels: number, length: number) {
      ctx.created++;
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: (c: number) => data[c] };
    },
  };
  return ctx;
}

describe("roomImpulseResponse", () => {
  it("is built once per audio context and reused", () => {
    const ctx = fakeContext();
    const first = roomImpulseResponse(ctx as unknown as AudioContext);
    expect(roomImpulseResponse(ctx as unknown as AudioContext)).toBe(first);
    expect(ctx.created).toBe(1);
  });

  it("each new context gets its own", () => {
    const a = fakeContext();
    const b = fakeContext();
    expect(roomImpulseResponse(a as unknown as AudioContext)).not.toBe(roomImpulseResponse(b as unknown as AudioContext));
  });
});
