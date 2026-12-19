import { describe, expect, it } from "vitest";
import { prefillQuery, valuesFromQuery } from "@/lib/books/prefill";

describe("prefillQuery / valuesFromQuery", () => {
  it("transporte un résultat jusqu'au formulaire", () => {
    const query = prefillQuery({
      source: "openlibrary", sourceId: "/works/OL1226056W", title: "La promesse de l'aube", author: "Romain Gary",
      pages: 390, isbn: "9782070363735", coverUrl: "https://covers.openlibrary.org/b/id/15125969-M.jpg?default=false",
      genre: "roman", french: 2,
    });
    const values = valuesFromQuery(Object.fromEntries(new URLSearchParams(query)));
    expect(values).toMatchObject({
      title: "La promesse de l'aube", author: "Romain Gary", pages: "390", genre: "roman",
      coverCandidate: "https://covers.openlibrary.org/b/id/15125969-M.jpg?default=false",
      coverChoice: "dessinee",
      isbn: "9782070363735", source: "openlibrary", sourceId: "/works/OL1226056W", dateMode: "complete",
    });
  });

  it("ignore une image non https, un genre inconnu et des pages invalides", () => {
    const values = valuesFromQuery({ titre: "A", couverture: "http://x/a.jpg", genre: "horreur", pages: "12abc" });
    expect(values).toMatchObject({ title: "A", coverCandidate: "", genre: "", pages: "", source: "manual" });
  });
});
