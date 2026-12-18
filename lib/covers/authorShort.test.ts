import { describe, expect, it } from "vitest";
import { authorShort } from "@/lib/covers/authorShort";

describe("authorShort", () => {
  it.each([
    ["Romain Gary", "R. Gary"],
    ["Léon Tolstoï", "L. Tolstoï"],
    ["Jean-Paul Sartre", "J.-P. Sartre"],
    ["Antoine de Saint-Exupéry", "A. de Saint-Exupéry"],
    ["Victor Marie Hugo", "V. M. Hugo"],
    ["Homère", "Homère"],
    ["  Jules   Verne  ", "J. Verne"],
    ["Gilles Deleuze, Félix Guattari", "G. Deleuze"],
    ["Goscinny & Uderzo", "Goscinny"],
  ])("%s → %s", (input, expected) => {
    expect(authorShort(input)).toBe(expected);
  });

  it("renvoie une chaîne vide sans auteur", () => {
    expect(authorShort(null)).toBe("");
    expect(authorShort("")).toBe("");
  });
});
