import { describe, expect, it } from "vitest";
import { bilanYears, yearStats, type BilanReading } from "@/lib/stats/yearStats";

let n = 0;
const r = (over: Partial<BilanReading> & { author?: string | null; genre?: string | null; pages?: number | null }): BilanReading => {
  const { author = null, genre = null, pages = null, ...rest } = over;
  n++;
  return {
    id: `r${n}`, finished_on: null, finished_year: 2025, rating: null, favorite: false,
    book: { id: `b${n}`, title: `Livre ${n}`, author, genre, pages, cover_url: null },
    ...rest,
  };
};

const READINGS: BilanReading[] = [
  r({ finished_on: "2025-01-10", author: "Romain Gary", genre: "roman", pages: 300, rating: 5, favorite: true }),
  r({ finished_on: "2025-01-28", author: "Romain Gary", genre: "roman", pages: 200, rating: 4 }),
  r({ finished_on: "2025-06-02", author: "Laurent Gaudé", genre: "classique", rating: 3 }),
  r({ author: "René Barjavel", genre: null, pages: 400 }), // année seule
  r({ finished_year: 2024, finished_on: "2024-03-01" }),
  r({ finished_year: null }),
];

describe("yearStats", () => {
  const s = yearStats(READINGS, 2025);

  it("compte livres et pages (pages inconnues à part)", () => {
    expect(s.books).toBe(4);
    expect(s.pages).toBe(900);
    expect(s.pagesUnknown).toBe(1);
  });

  it("lectures par mois : dates sans mois exclues et comptées à part", () => {
    expect(s.perMonth).toEqual([2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
    expect(s.monthUnknown).toBe(1);
  });

  it("genres, plus lus d'abord, non précisé en dernier", () => {
    expect(s.genres).toEqual([
      { label: "Roman", count: 2 },
      { label: "Classique", count: 1 },
      { label: "Genre non précisé", count: 1 },
    ]);
  });

  it("auteur le plus lu (au moins deux lectures), mieux notés, coups de cœur", () => {
    expect(s.topAuthor).toEqual({ name: "Romain Gary", count: 2 });
    expect(s.bestRated.map((x) => x.rating)).toEqual([5, 4]);
    expect(s.favorites).toHaveLength(1);
  });

  it("pages par mois, moyennes, plus long et plus court", () => {
    expect(s.pagesPerMonth.slice(0, 6)).toEqual([500, 0, 0, 0, 0, 0]);
    expect(s.averageRating).toBe(4);
    expect(s.averagePages).toBe(300);
    expect(s.longest?.book.pages).toBe(400);
    expect(s.shortest?.book.pages).toBe(200);
  });

  it("formats, non précisé en dernier ; toutes les lectures, plus récente d'abord", () => {
    const withFormats = yearStats(
      [r({ format: "audio" }), r({ format: "papier" }), r({ format: "papier" }), r({})],
      2025,
    );
    expect(withFormats.formats).toEqual([
      { label: "Papier", count: 2 },
      { label: "Audio", count: 1 },
      { label: "Format non précisé", count: 1 },
    ]);
    expect(s.all.map((x) => x.finished_on)).toEqual(["2025-06-02", "2025-01-28", "2025-01-10", null]);
  });

  it("un seul livre avec pages : pas de « plus court »", () => {
    expect(yearStats([r({ pages: 120 })], 2025).shortest).toBeNull();
  });

  it("compare à l'année précédente", () => {
    expect(s.previousBooks).toBe(1);
    expect(yearStats(READINGS, 2024).previousBooks).toBeNull();
  });

  it("année vide", () => {
    const empty = yearStats(READINGS, 2010);
    expect(empty).toMatchObject({ books: 0, pages: 0, topAuthor: null, genres: [], perMonth: Array(12).fill(0) });
  });

  it("années disponibles, sans les dates inconnues", () => {
    expect(bilanYears(READINGS)).toEqual([2025, 2024]);
  });
});
