import { describe, expect, it } from "vitest";
import { toRows } from "@/lib/covers/rows";

describe("toRows", () => {
  it("découpe par 3 avec une dernière rangée incomplète", () => {
    expect(toRows([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
  });

  it("renvoie aucune rangée pour une liste vide", () => {
    expect(toRows([], 3)).toEqual([]);
  });

  it("refuse une taille invalide", () => {
    expect(() => toRows([1], 0)).toThrow();
  });
});
