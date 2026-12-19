import { describe, expect, it } from "vitest";
import { COVER_MOTIFS, COVER_PALETTE_COUNT, coverMotif, coverPalette, hashString } from "@/lib/covers/hash";
import { MOTIFS } from "@/lib/covers/motifs";

describe("hashString", () => {
  it("est déterministe", () => {
    expect(hashString("Siddhartha")).toBe(hashString("Siddhartha"));
  });

  it("change avec la graine", () => {
    expect(hashString("Siddhartha", 1)).not.toBe(hashString("Siddhartha", 2));
  });
});

describe("coverPalette", () => {
  it("reste dans les bornes, ignore casse et espaces, utilise toutes les palettes", () => {
    for (const t of ["A", "Ravage", ""]) {
      expect(coverPalette(t)).toBeGreaterThanOrEqual(1);
      expect(coverPalette(t)).toBeLessThanOrEqual(COVER_PALETTE_COUNT);
    }
    expect(coverPalette("  Ravage ")).toBe(coverPalette("ravage"));
    const many = Array.from({ length: 200 }, (_, i) => `Livre ${i}`);
    expect(new Set(many.map(coverPalette)).size).toBe(COVER_PALETTE_COUNT);
  });
});

describe("catalogue des gravures", () => {
  it("au moins 50 gravures, chacune avec nom, dessin, familles et mots-clés", () => {
    expect(COVER_MOTIFS.length).toBeGreaterThanOrEqual(50);
    for (const m of COVER_MOTIFS) {
      expect(MOTIFS[m].label).not.toBe("");
      expect(MOTIFS[m].svg).toMatch(/<(path|circle|rect|g|ellipse)/);
      expect(MOTIFS[m].families.length).toBeGreaterThan(0);
      expect(MOTIFS[m].keywords.length).toBeGreaterThan(0);
    }
  });

  it("des mots-clés sans accents ni majuscules", () => {
    for (const m of COVER_MOTIFS) {
      for (const k of MOTIFS[m].keywords) expect(k).toMatch(/^[a-z0-9]+$/);
    }
  });
});

describe("coverMotif", () => {
  it("prend la gravure choisie à la main", () => {
    expect(coverMotif("Ravage", "science-fiction", "phare")).toBe("phare");
  });

  it("ignore un choix inconnu", () => {
    expect(COVER_MOTIFS).toContain(coverMotif("Ravage", null, "licorne"));
  });

  it.each([
    ["Le Loup des steppes", "loup"],
    ["Vingt mille lieues sous les mers", "vagues"],
    ["La Nuit étoilée", "nuit"],
    ["Le Château de ma mère", "chateau"],
    ["Moby Dick", "baleine"],
    ["Le Vieil Homme et la Mer", "poisson"],
    ["Les Fleurs du mal", "rose"],
    ["Le Petit Prince", "bateau-papier"],
  ])("« %s » → %s", (title, motif) => {
    expect(coverMotif(title)).toBe(motif);
  });

  it("sans mot reconnu, suit le genre", () => {
    const sf = coverMotif("Ubik", "science-fiction");
    expect(MOTIFS[sf].families).toContain("science-fiction");
    const polar = coverMotif("Ubik", "policier");
    expect(MOTIFS[polar].families).toContain("policier");
  });

  it("toujours la même pour un même livre, casse et espaces ignorés", () => {
    expect(coverMotif("  Ubik ")).toBe(coverMotif("ubik"));
  });

  it("varie d'un titre à l'autre", () => {
    const many = Array.from({ length: 300 }, (_, i) => `Xyz ${i}`);
    expect(new Set(many.map((t) => coverMotif(t))).size).toBeGreaterThan(40);
  });
});
