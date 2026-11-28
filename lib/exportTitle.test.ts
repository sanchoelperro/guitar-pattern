import { describe, expect, it } from "vitest";
import { cleanTitle, DEFAULT_TITLE, MAX_TITLE_LENGTH, suggestedFileName } from "@/lib/exportTitle";

describe("cleanTitle", () => {
  it("trims and collapses whitespace", () => {
    expect(cleanTitle("  Study   in  A minor ")).toBe("Study in A minor");
  });

  it("falls back to the default when empty", () => {
    expect(cleanTitle("   ")).toBe(DEFAULT_TITLE);
  });

  it("caps the length", () => {
    expect(cleanTitle("x".repeat(100))).toHaveLength(MAX_TITLE_LENGTH);
  });
});

describe("suggestedFileName", () => {
  it("replaces characters Windows forbids", () => {
    expect(suggestedFileName('Waltz: "No. 1" 3/4?')).toBe("Waltz- -No. 1- 3-4-");
  });

  it("drops trailing dots", () => {
    expect(suggestedFileName("Etude...")).toBe("Etude");
  });

  it("never returns an empty name", () => {
    expect(suggestedFileName("...")).toBe(DEFAULT_TITLE);
  });
});
