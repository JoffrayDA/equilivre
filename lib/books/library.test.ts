import { describe, expect, it } from "vitest";
import { filterLibrary, hasFilters, parseLibraryParams, type LibraryBook, type LibraryReading } from "@/lib/books/library";

const reading = (over: Partial<LibraryReading>): LibraryReading => ({
  finished_on: null, finished_year: null, rating: null, favorite: false, format: null, created_at: "2026-01-01T00:00:00Z", ...over,
});

const BOOKS: LibraryBook[] = [
  { id: "gary", title: "La Promesse de l'aube", author: "Romain Gary", cover_url: null, genre: "biographie",
    readings: [reading({ finished_year: 2023, rating: 5, favorite: true, format: "papier" })] },
  { id: "gaude", title: "Le Soleil des Scorta", author: "Laurent Gaudé", cover_url: null, genre: "roman",
    readings: [reading({ finished_year: 2025, finished_on: "2025-06-01", rating: 4, format: "liseuse" })] },
  { id: "barjavel", title: "La Nuit des temps", author: "René Barjavel", cover_url: null, genre: "science-fiction",
    readings: [reading({ finished_year: 2020, rating: 3 }), reading({ finished_year: 2026, format: "audio" })] },
  { id: "anonyme", title: "Ravage", author: null, cover_url: null, genre: null, readings: [reading({})] },
];

const ids = (books: LibraryBook[]) => books.map((b) => b.id);
const params = (query: Record<string, string>) => parseLibraryParams(query);

describe("filterLibrary", () => {
  it("par défaut : lecture la plus récente d'abord, dates inconnues à la fin", () => {
    expect(ids(filterLibrary(BOOKS, params({})))).toEqual(["barjavel", "gaude", "gary", "anonyme"]);
  });

  it("recherche dans le titre et l'auteur, accents ignorés", () => {
    expect(ids(filterLibrary(BOOKS, params({ q: "gaude" })))).toEqual(["gaude"]);
    expect(ids(filterLibrary(BOOKS, params({ q: "nuit barjavel" })))).toEqual(["barjavel"]);
  });

  it("filtres genre, format (n'importe quelle lecture) et coups de cœur", () => {
    expect(ids(filterLibrary(BOOKS, params({ genre: "roman" })))).toEqual(["gaude"]);
    expect(ids(filterLibrary(BOOKS, params({ format: "audio" })))).toEqual(["barjavel"]);
    expect(ids(filterLibrary(BOOKS, params({ coeur: "1" })))).toEqual(["gary"]);
  });

  it("tri par note (meilleure lecture), puis par date", () => {
    expect(ids(filterLibrary(BOOKS, params({ tri: "note" })))).toEqual(["gary", "gaude", "barjavel", "anonyme"]);
  });

  it("tri par nom d'auteur, livres sans auteur à la fin", () => {
    expect(ids(filterLibrary(BOOKS, params({ tri: "auteur" })))).toEqual(["barjavel", "gary", "gaude", "anonyme"]);
  });
});

describe("parseLibraryParams", () => {
  it("ignore les valeurs inconnues", () => {
    expect(parseLibraryParams({ genre: "horreur", format: "vinyle", tri: "prix", coeur: "oui" })).toEqual({
      q: "", genre: "", format: "", coeur: false, tri: "date",
    });
    expect(hasFilters(parseLibraryParams({ tri: "note" }))).toBe(false);
    expect(hasFilters(parseLibraryParams({ q: "x" }))).toBe(true);
  });
});
