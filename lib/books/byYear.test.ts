import { describe, expect, it } from "vitest";
import { groupByYear } from "@/lib/books/byYear";

describe("groupByYear", () => {
  it("trie les années, date inconnue en dernier, ordre interne conservé", () => {
    const items = [
      { id: "a", finished_year: 2025 },
      { id: "b", finished_year: null },
      { id: "c", finished_year: 2026 },
      { id: "d", finished_year: 2025 },
      { id: "e", finished_year: 2019 },
    ];
    expect(groupByYear(items)).toEqual([
      { year: 2026, items: [{ id: "c", finished_year: 2026 }] },
      { year: 2025, items: [{ id: "a", finished_year: 2025 }, { id: "d", finished_year: 2025 }] },
      { year: 2019, items: [{ id: "e", finished_year: 2019 }] },
      { year: null, items: [{ id: "b", finished_year: null }] },
    ]);
  });

  it("renvoie une liste vide sans lecture", () => {
    expect(groupByYear([])).toEqual([]);
  });
});
