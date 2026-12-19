import { describe, expect, it, vi } from "vitest";
import { guessGenre } from "@/lib/books/genreGuess";
import { normalizeIsbn } from "@/lib/books/isbn";
import {
  googleCover,
  googleUrl,
  mergeResults,
  normalizeGoogle,
  normalizeOpenLibrary,
  openLibraryUrl,
  searchBooks,
  type SearchResult,
} from "@/lib/books/search";

// Extraits de vraies réponses Open Library (décembre 2026).
const OL_PROMESSE = {
  docs: [
    {
      key: "/works/OL1226122W", title: "La promesse de l'aube", author_name: ["Romain Gary"], cover_i: 538926,
      number_of_pages_median: 374, language: ["fre"], subject: ["Biography", "French Authors"],
      editions: { docs: [{ key: "/books/OL8104051M", cover_i: 538926, isbn: ["9780785923091", "0785923098"] }] },
    },
    {
      key: "/works/OL1226127W", title: "Promise at Dawn", author_name: ["Romain Gary"], cover_i: 598061,
      language: ["fre", "ger", "eng"],
      editions: { docs: [{ key: "/books/OL16695256M", language: ["ger"], isbn: ["9783492107082"] }] },
    },
    {
      key: "/works/OL1226056W", title: "La promesse de l'aube", author_name: ["Romain Gary"], cover_i: 967213,
      language: ["fre"], subject: ["Modern fiction"],
      editions: { docs: [{ key: "/books/OL8837894M", cover_i: 15125969, language: ["fre"], isbn: ["9782070363735", "2070363732"] }] },
    },
    { key: "/works/OL1226057W", title: "La promesse de l'aube, recit", author_name: ["Romain Gary"], editions: { docs: [{}] } },
  ],
};

const GOOGLE_SIDDHARTHA = {
  items: [
    {
      id: "abc123",
      volumeInfo: {
        title: "Siddhartha", authors: ["Hermann Hesse"], pageCount: 157, categories: ["Fiction"], language: "fr",
        industryIdentifiers: [{ type: "ISBN_10", identifier: "2253006017" }, { type: "ISBN_13", identifier: "9782253006015" }],
        imageLinks: { thumbnail: "http://books.google.com/books/content?id=abc123&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api" },
      },
    },
    { id: "nocover", volumeInfo: { title: "Siddhartha", authors: ["H. Hesse"], language: "en" } },
  ],
};

const result = (over: Partial<SearchResult>): SearchResult => ({
  source: "openlibrary", sourceId: "x", title: "T", author: null, pages: null, isbn: null,
  coverUrl: null, genre: null, french: 0, ...over,
});

describe("normalizeIsbn", () => {
  it("accepte ISBN-13 et ISBN-10 avec tirets, convertit en 13", () => {
    expect(normalizeIsbn("978-2-07-036373-5")).toBe("9782070363735");
    expect(normalizeIsbn("2070363732")).toBe("9782070363735");
    expect(normalizeIsbn("2-253-00601-7")).toBe("9782253006015");
  });

  it("refuse une clé de contrôle fausse ou un texte", () => {
    expect(normalizeIsbn("9782070363736")).toBeNull();
    expect(normalizeIsbn("Siddhartha")).toBeNull();
    expect(normalizeIsbn("")).toBeNull();
  });
});

describe("guessGenre", () => {
  it("devine le genre, règles précises avant « roman »", () => {
    expect(guessGenre(["French Science fiction"])).toBe("science-fiction");
    expect(guessGenre(["Biography", "French Authors"])).toBe("biographie");
    expect(guessGenre(["Fiction", "Family"])).toBe("roman");
    expect(guessGenre(["Fiction", "Detective and mystery stories"])).toBe("policier");
    expect(guessGenre(["Comics & Graphic Novels / Manga"])).toBe("bd");
  });

  it("ne devine rien sans sujet reconnu", () => {
    expect(guessGenre(["Buddhism"])).toBeNull();
    expect(guessGenre(["Buddhism", "History"])).toBeNull();
    expect(guessGenre([])).toBeNull();
  });
});

describe("normalizeOpenLibrary", () => {
  const results = normalizeOpenLibrary(OL_PROMESSE);

  it("prend couverture et ISBN de l'édition française", () => {
    expect(results[2]).toMatchObject({
      title: "La promesse de l'aube",
      author: "Romain Gary",
      isbn: "9782070363735",
      coverUrl: "https://covers.openlibrary.org/b/id/15125969-M.jpg?default=false",
      genre: "roman",
      french: 2,
    });
  });

  it("n'utilise pas l'ISBN d'une édition étrangère", () => {
    expect(results[1]).toMatchObject({ isbn: null, french: 1, coverUrl: expect.stringContaining("598061") });
  });

  it("garde un livre sans couverture, ni pages", () => {
    expect(results[3]).toMatchObject({ coverUrl: null, pages: null, french: 0 });
  });

  it("toutes les couvertures sont en https", () => {
    for (const r of results) if (r.coverUrl) expect(r.coverUrl.startsWith("https://")).toBe(true);
  });
});

describe("normalizeGoogle", () => {
  const results = normalizeGoogle(GOOGLE_SIDDHARTHA);

  it("lit titre, auteur, pages, ISBN-13 et langue", () => {
    expect(results[0]).toMatchObject({
      source: "google", sourceId: "abc123", title: "Siddhartha", author: "Hermann Hesse",
      pages: 157, isbn: "9782253006015", genre: "roman", french: 2,
    });
  });

  it("passe la vignette en https et retire l'effet de page cornée", () => {
    expect(results[0].coverUrl).toBe(
      "https://books.google.com/books/content?id=abc123&printsec=frontcover&img=1&zoom=1&source=gbs_api",
    );
    expect(results[1].coverUrl).toBeNull();
  });

  it("refuse une image hors des domaines Google", () => {
    expect(googleCover("http://example.com/a.jpg")).toBeNull();
  });
});

describe("mergeResults", () => {
  it("met les éditions françaises puis les couvertures en tête", () => {
    const merged = mergeResults([], [
      result({ sourceId: "en", title: "A", french: 0, coverUrl: "https://c/1" }),
      result({ sourceId: "fr-sans", title: "B", french: 2 }),
      result({ sourceId: "fr-avec", title: "C", french: 2, coverUrl: "https://c/2" }),
    ]);
    expect(merged.map((r) => r.sourceId)).toEqual(["fr-avec", "fr-sans", "en"]);
  });

  it("fusionne les doublons (titre + auteur, accents et casse ignorés) en complétant", () => {
    const merged = mergeResults(
      [result({ source: "google", sourceId: "g", title: "La Promesse de l'Aube", author: "Romain Gary", french: 2, coverUrl: "https://c/3" })],
      [result({ sourceId: "o", title: "La promesse de l’aube", author: "R. Gary", french: 2, pages: 374, isbn: "9782070363735" })],
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ source: "google", coverUrl: "https://c/3", pages: 374, isbn: "9782070363735" });
  });

  it("le titre proche de la recherche passe avant la langue", () => {
    const merged = mergeResults(
      [],
      [
        result({ sourceId: "hors-sujet", title: "The Eye of the World", french: 2, coverUrl: "https://c/1" }),
        result({ sourceId: "barjavel", title: "La Nuit des temps", author: "René Barjavel", french: 2 }),
        result({ sourceId: "contient", title: "Dans la nuit des temps", french: 2, coverUrl: "https://c/2" }),
      ],
      "la nuit des temps",
    );
    expect(merged.map((r) => r.sourceId)).toEqual(["barjavel", "contient", "hors-sujet"]);
  });

  it("fusionne aussi deux titres différents au même ISBN", () => {
    const merged = mergeResults([], [
      result({ sourceId: "1", title: "Le soleil des Scorta", isbn: "9782742751419" }),
      result({ sourceId: "2", title: "La Soleil Des Scorta", isbn: "9782742751419" }),
    ]);
    expect(merged).toHaveLength(1);
  });
});

describe("searchBooks", () => {
  const okJson = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

  it("sans clé Google : n'appelle qu'Open Library", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => okJson(OL_PROMESSE));
    const { results, unavailable } = await searchBooks("La Promesse de l'aube", { fetchFn });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String(fetchFn.mock.calls[0][0])).toContain("openlibrary.org");
    expect(unavailable).toBe(false);
    expect(results[0]).toMatchObject({ isbn: "9782070363735" });
  });

  it("Google limité (429) : résultats Open Library, sans erreur", async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) =>
      String(url).includes("googleapis") ? new Response("{}", { status: 429 }) : okJson(OL_PROMESSE),
    );
    const outcome = await searchBooks("La Promesse de l'aube", { fetchFn, googleKey: "cle-de-test" });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(outcome.unavailable).toBe(false);
    expect(outcome.results.length).toBeGreaterThan(0);
  });

  it("avec Google : ses résultats français passent devant", async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) =>
      okJson(String(url).includes("googleapis") ? GOOGLE_SIDDHARTHA : { docs: [] }),
    );
    const { results } = await searchBooks("Siddhartha", { fetchFn, googleKey: "cle-de-test" });
    expect(results[0]).toMatchObject({ source: "google", isbn: "9782253006015" });
  });

  it("signale l'indisponibilité seulement si personne ne répond", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("réseau coupé");
    });
    expect((await searchBooks("x", { fetchFn })).unavailable).toBe(true);
  });

  it("recherche par ISBN sur les deux sources", () => {
    expect(openLibraryUrl("2-07-036373-2")).toContain("isbn=9782070363735");
    expect(googleUrl("2070363732", "k")).toContain("q=isbn%3A9782070363735");
    expect(openLibraryUrl("Siddhartha")).toContain("q=Siddhartha");
  });
});
