import { describe, expect, it } from "vitest";
import { isLongTitle } from "@/lib/covers/titleSize";

describe("isLongTitle", () => {
  it("garde la taille normale pour un titre court", () => {
    expect(isLongTitle("Brume")).toBe(false);
    expect(isLongTitle("Les Heures lentes")).toBe(false);
    expect(isLongTitle("Siddhartha")).toBe(false);
  });

  it("réduit un titre long", () => {
    expect(isLongTitle("Le Très Long Voyage de la dernière bibliothécaire")).toBe(true);
  });

  it("réduit un titre court contenant un mot très long", () => {
    expect(isLongTitle("Anticonstitutionnellement")).toBe(true);
    expect(isLongTitle("Image introuvable")).toBe(true);
  });

  it("est plus strict quand un marque-page prend de la place", () => {
    expect(isLongTitle("Siddhartha", true)).toBe(true);
    expect(isLongTitle("La Promesse de l’aube", true)).toBe(false);
  });

  it("ne compte pas l'apostrophe ni le trait d'union dans un mot", () => {
    expect(isLongTitle("L’Atlas des choses")).toBe(false);
    expect(isLongTitle("Peut-être demain")).toBe(false);
  });
});
