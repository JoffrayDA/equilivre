import { describe, expect, it } from "vitest";
import { isbnFromBarcodes } from "@/lib/books/scan";

describe("isbnFromBarcodes", () => {
  it("garde un EAN-13 qui est un ISBN valide", () => {
    expect(isbnFromBarcodes(["9782070409228"])).toBe("9782070409228");
  });

  it("ignore les codes qui ne sont pas des ISBN (magasin, prix, mauvaise clé)", () => {
    expect(isbnFromBarcodes(["3017620422003", "51299", "9782070409229"])).toBeNull();
  });

  it("prend le premier ISBN parmi plusieurs codes", () => {
    expect(isbnFromBarcodes(["3017620422003", "9782742751419", "9782070409228"])).toBe("9782742751419");
  });

  it("refuse un ISBN-10 brut : un code-barres de livre est toujours en 13 chiffres", () => {
    expect(isbnFromBarcodes(["2070409228"])).toBeNull();
  });
});
