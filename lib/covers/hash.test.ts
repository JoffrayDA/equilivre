import { describe, expect, it } from "vitest";
import {
  COVER_MOTIFS,
  COVER_PALETTE_COUNT,
  coverMotif,
  coverPalette,
  hashString,
} from "@/lib/covers/hash";

describe("hashString", () => {
  it("est déterministe", () => {
    expect(hashString("Siddhartha")).toBe(hashString("Siddhartha"));
  });

  it("change avec la graine", () => {
    expect(hashString("Siddhartha", 1)).not.toBe(hashString("Siddhartha", 2));
  });
});

describe("coverPalette / coverMotif", () => {
  const titles = ["A", "Ravage", "Anna Karénine", "Vingt mille lieues sous les mers", ""];

  it("reste dans les bornes", () => {
    for (const t of titles) {
      const p = coverPalette(t);
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(COVER_PALETTE_COUNT);
      expect(COVER_MOTIFS).toContain(coverMotif(t));
    }
  });

  it("ignore la casse et les espaces autour", () => {
    expect(coverPalette("  Ravage ")).toBe(coverPalette("ravage"));
    expect(coverMotif("  Ravage ")).toBe(coverMotif("ravage"));
  });

  it("répartit les titres sur plusieurs palettes et motifs", () => {
    const many = Array.from({ length: 200 }, (_, i) => `Livre ${i}`);
    expect(new Set(many.map(coverPalette)).size).toBe(COVER_PALETTE_COUNT);
    expect(new Set(many.map(coverMotif)).size).toBe(COVER_MOTIFS.length);
  });
});
