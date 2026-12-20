import { describe, expect, it } from "vitest";
import { editionCovers, findCovers, sameBook, uniqueCovers } from "@/lib/books/covers";
import type { SearchResult } from "@/lib/books/search";

const result = (over: Partial<SearchResult>): SearchResult => ({
  source: "openlibrary", sourceId: "/works/OL1W", title: "Le Soleil des Scorta", author: "Laurent Gaudé",
  pages: null, isbn: null, coverUrl: null, genre: null, french: 2, ...over,
});

describe("couvertures", () => {
  it("éditions : françaises d'abord, une image par édition, ids invalides ignorés", () => {
    const json = {
      entries: [
        { covers: [11, 12], languages: [{ key: "/languages/eng" }] },
        { covers: [-1] },
        { covers: [21], languages: [{ key: "/languages/fre" }] },
      ],
    };
    expect(editionCovers(json)).toEqual([
      "https://covers.openlibrary.org/b/id/21-M.jpg?default=false",
      "https://covers.openlibrary.org/b/id/11-M.jpg?default=false",
    ]);
    expect(editionCovers(null)).toEqual([]);
  });

  it("garde les résultats du même livre (titre proche, même auteur)", () => {
    const results = [
      result({ sourceId: "a" }),
      result({ sourceId: "b", author: "Marcel Pagnol" }),
      result({ sourceId: "c", title: "Eldorado" }),
      result({ sourceId: "d", author: null }),
    ];
    expect(sameBook(results, "Soleil des Scorta", "L. Gaudé").map((r) => r.sourceId)).toEqual(["a", "d"]);
  });

  it("sans doublon ni vide, au plus douze", () => {
    expect(uniqueCovers(["a", null, "a", "b", undefined])).toEqual(["a", "b"]);
    expect(uniqueCovers(Array.from({ length: 20 }, (_, i) => `u${i}`))).toHaveLength(12);
  });

  it("assemble ISBN, résultats et éditions", async () => {
    const fetchFn = (async (url: string) => {
      const body = String(url).includes("/editions.json")
        ? { entries: [{ covers: [7] }] }
        : { docs: [{ key: "/works/OL9W", title: "Le Soleil des Scorta", author_name: ["Laurent Gaudé"], cover_i: 5 }] };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const covers = await findCovers({ title: "Le Soleil des Scorta", author: "Laurent Gaudé", isbn: "9782742756544" }, { fetchFn });
    expect(covers).toEqual([
      "https://covers.openlibrary.org/b/isbn/9782742756544-M.jpg?default=false",
      "https://covers.openlibrary.org/b/id/5-M.jpg?default=false",
      "https://covers.openlibrary.org/b/id/7-M.jpg?default=false",
    ]);
  });

  it("sans titre : rien", async () => {
    expect(await findCovers({ title: " ", author: null, isbn: null })).toEqual([]);
  });
});
