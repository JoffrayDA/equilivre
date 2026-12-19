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
      q: "", genre: "", format: "", coeur: false, pretes: false, tri: "date",
    });
    expect(hasFilters(parseLibraryParams({ tri: "note" }))).toBe(false);
    expect(hasFilters(parseLibraryParams({ q: "x" }))).toBe(true);
  });
});

describe("séries", () => {
  const book = (id: string, title: string, series: string | null, series_index: number | null): LibraryBook => ({
    id, title, author: null, cover_url: null, genre: null, series, series_index,
    readings: [reading({ finished_year: 2025 })],
  });
  const books = [
    book("a", "Ravage", null, null),
    book("b", "Les Misérables II", "Les Misérables", 2),
    book("c", "Dune", "Dune", 1),
    book("d", "Les Misérables I", "Les Misérables", 1),
  ];

  it("trie par série puis par tome, hors série en dernier", () => {
    expect(filterLibrary(books, parseLibraryParams({ tri: "serie" })).map((b) => b.id)).toEqual(["c", "d", "b", "a"]);
  });

  it("la recherche trouve aussi le nom de la série", () => {
    expect(filterLibrary(books, parseLibraryParams({ q: "miserables" })).map((b) => b.id).sort()).toEqual(["b", "d"]);
  });
});

describe("prêts", () => {
  it("filtre les livres prêtés", () => {
    const lent: LibraryBook = { ...BOOKS[0], id: "prete", lent_to: "Paul" };
    expect(filterLibrary([...BOOKS, lent], parseLibraryParams({ pretes: "1" })).map((b) => b.id)).toEqual(["prete"]);
    expect(hasFilters(parseLibraryParams({ pretes: "1" }))).toBe(true);
  });
});
