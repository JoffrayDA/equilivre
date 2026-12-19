import { describe, expect, it } from "vitest";
import {
  bookState,
  filterLibrary,
  groupLibrary,
  hasFilters,
  inLibrary,
  libraryHref,
  parseLibraryParams,
  statusCounts,
  type LibraryBook,
  type LibraryReading,
} from "@/lib/books/library";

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
      q: "", statut: "lus", genre: "", format: "", coeur: false, pretes: false, tri: "date",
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
  it("filtre Prêtés (et ancien onglet ?statut=pretes)", () => {
    const lent: LibraryBook = { ...BOOKS[0], id: "prete", lent_to: "Paul" };
    expect(filterLibrary([...BOOKS, lent], parseLibraryParams({ pretes: "1" })).map((b) => b.id)).toEqual(["prete"]);
    expect(parseLibraryParams({ statut: "pretes" })).toMatchObject({ statut: "lus", pretes: true });
  });
});

describe("lu, en cours, pas encore lu", () => {
  const pile: LibraryBook = {
    id: "pile", title: "Germinal", author: "Émile Zola", cover_url: null, genre: "classique",
    created_at: "2026-02-01T00:00:00Z", readings: [], wishes: { kind: "pile" },
  };
  const courant: LibraryBook = {
    id: "courant", title: "Dune", author: "Frank Herbert", cover_url: null, genre: "science-fiction",
    readings: [], current_reads: { started_on: "2026-12-01" },
  };
  const aAcheter: LibraryBook = {
    id: "achat", title: "Ubik", author: "Philip K. Dick", cover_url: null, genre: null,
    readings: [], wishes: { kind: "acheter" },
  };
  // Lu (emprunté) et sur la liste d'achat : reste dans la bibliothèque.
  const luAAcheter: LibraryBook = { ...BOOKS[1], id: "lu-achat", wishes: { kind: "acheter" } };
  const all = [...BOOKS, pile, courant, aAcheter, luAAcheter];

  it("la liste d'achat seule n'est pas dans la bibliothèque", () => {
    expect(all.filter(inLibrary).map((b) => b.id)).not.toContain("achat");
    expect(all.filter(inLibrary).map((b) => b.id)).toContain("lu-achat");
  });

  it("état de chaque livre", () => {
    expect([bookState(pile), bookState(courant), bookState(BOOKS[0])]).toEqual(["pile", "en_cours", "lu"]);
  });

  it("onglets et leurs nombres", () => {
    const books = all.filter(inLibrary);
    expect(statusCounts(books)).toEqual({ lus: 5, a_lire: 2 });
    expect(filterLibrary(books, parseLibraryParams({ statut: "a_lire" })).map((b) => b.id).sort()).toEqual(["courant", "pile"]);
    // Anciens liens
    expect(parseLibraryParams({ statut: "pile" }).statut).toBe("a_lire");
    expect(parseLibraryParams({ statut: "en_cours" }).statut).toBe("a_lire");
  });

  it("rangement par année : en cours, années récentes d'abord, date inconnue, pas encore lus", () => {
    const books = all.filter(inLibrary);
    const sorted = ["lus", "a_lire"].flatMap((statut) => filterLibrary(books, parseLibraryParams({ statut, tri: "annee" })));
    const groups = groupLibrary(sorted, "annee");
    expect(groups.map((g) => [g.label, g.books.map((b) => b.id)])).toEqual([
      ["En cours", ["courant"]],
      ["2026", ["barjavel"]],
      ["2025", ["gaude", "lu-achat"]],
      ["2023", ["gary"]],
      ["Date inconnue", ["anonyme"]],
      ["Pas encore lus", ["pile"]],
    ]);
  });

  it("tri par défaut : une seule étagère, sans années", () => {
    expect(groupLibrary(filterLibrary(BOOKS, parseLibraryParams({})), "date")).toHaveLength(1);
  });

  it("rangement par genre, sans genre à la fin ; autres tris : une seule étagère", () => {
    const groups = groupLibrary(filterLibrary(BOOKS, parseLibraryParams({ tri: "genre" })), "genre");
    expect(groups.map((g) => g.label)).toEqual(["Biographie & mémoires", "Roman", "Science-fiction", "Sans genre"]);
    expect(groupLibrary(filterLibrary(BOOKS, parseLibraryParams({ tri: "titre" })), "titre")).toHaveLength(1);
    expect(groupLibrary([], "titre")).toEqual([]);
  });
});

describe("libraryHref", () => {
  it("garde les réglages, omet les valeurs par défaut", () => {
    const p = parseLibraryParams({ q: "zola", tri: "note" });
    expect(libraryHref(p, { statut: "a_lire" })).toBe("/?q=zola&statut=a_lire&tri=note");
    expect(libraryHref(p, { statut: "lus" })).toBe("/?q=zola&tri=note");
    expect(libraryHref(parseLibraryParams({}))).toBe("/");
  });
});
