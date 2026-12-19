import { describe, expect, it, vi } from "vitest";
import { guessGenre } from "@/lib/books/genreGuess";
import { normalizeIsbn } from "@/lib/books/isbn";
import {
  googleCover,
  isStudyGuide,
  withoutStudyGuides,
  googleUrl,
  normalizeGoogle,
  normalizeOpenLibrary,
  openLibraryIsbnCover,
  openLibraryUrl,
  rankResults,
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

// Forme d'une réponse Google Books (volumes).
const GOOGLE_SCORTA = {
  items: [
    {
      id: "g1",
      volumeInfo: {
        title: "Le soleil des Scorta", authors: ["Laurent Gaudé"], pageCount: 247, language: "fr",
        categories: ["Fiction"],
        industryIdentifiers: [{ type: "ISBN_10", identifier: "2742751414" }, { type: "ISBN_13", identifier: "9782742751419" }],
        imageLinks: { thumbnail: "http://books.google.com/books/content?id=g1&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api" },
      },
    },
    { id: "g2", volumeInfo: { title: "Sans image", language: "en", pageCount: 0 } },
    { volumeInfo: { title: "Sans identifiant" } },
  ],
};

const OL_SCORTA_SANS_IMAGE = {
  docs: [
    {
      key: "/works/OLS", title: "Le Soleil des Scorta", author_name: ["Laurent Gaudé"], language: ["fre"],
      editions: { docs: [{ key: "/books/OLSM", language: ["fre"], isbn: ["9782742751419"] }] },
    },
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

describe("Google Books", () => {
  it("normalise : ISBN-13, pages, genre, édition française", () => {
    const [scorta, autre] = normalizeGoogle(GOOGLE_SCORTA);
    expect(scorta).toMatchObject({
      source: "google", sourceId: "g1", author: "Laurent Gaudé", pages: 247,
      isbn: "9782742751419", genre: "roman", french: 2,
    });
    expect(autre).toMatchObject({ coverUrl: null, pages: null, french: 0 });
    expect(normalizeGoogle(GOOGLE_SCORTA)).toHaveLength(2);
  });

  it("vignette en https, sans page cornée, seulement chez Google", () => {
    const url = googleCover("http://books.google.com/books/content?id=g1&img=1&edge=curl");
    expect(url).toBe("https://books.google.com/books/content?id=g1&img=1");
    expect(googleCover("https://evil.example/x.jpg")).toBeNull();
    expect(googleCover(undefined)).toBeNull();
  });

  it("URL : français par titre, isbn: par ISBN", () => {
    expect(googleUrl("Siddhartha", "k")).toContain("langRestrict=fr");
    expect(googleUrl("2-07-036373-2", "k")).toContain("q=isbn%3A9782070363735");
    expect(googleUrl("2-07-036373-2", "k")).not.toContain("langRestrict");
  });
});

describe("rankResults", () => {
  it("met les éditions françaises puis les couvertures en tête", () => {
    const merged = rankResults([
      result({ sourceId: "en", title: "A", french: 0, coverUrl: "https://c/1" }),
      result({ sourceId: "fr-sans", title: "B", french: 2 }),
      result({ sourceId: "fr-avec", title: "C", french: 2, coverUrl: "https://c/2" }),
    ]);
    expect(merged.map((r) => r.sourceId)).toEqual(["fr-avec", "fr-sans", "en"]);
  });

  it("fusionne les doublons (titre + auteur, accents et casse ignorés) en complétant", () => {
    const merged = rankResults([
      result({ sourceId: "a", title: "La Promesse de l'Aube", author: "Romain Gary", french: 2, coverUrl: "https://c/3" }),
      result({ sourceId: "b", title: "La promesse de l’aube", author: "R. Gary", french: 2, pages: 374, isbn: "9782070363735" }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ sourceId: "a", coverUrl: "https://c/3", pages: 374, isbn: "9782070363735" });
  });

  it("le titre proche de la recherche passe avant la langue", () => {
    const merged = rankResults(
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
    const merged = rankResults([
      result({ sourceId: "1", title: "Le soleil des Scorta", isbn: "9782742751419" }),
      result({ sourceId: "2", title: "La Soleil Des Scorta", isbn: "9782742751419" }),
    ]);
    expect(merged).toHaveLength(1);
  });
});

describe("searchBooks", () => {
  const okJson = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

  it("interroge Open Library et classe les résultats", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => okJson(OL_PROMESSE));
    const { results, unavailable } = await searchBooks("La Promesse de l'aube", { fetchFn });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String(fetchFn.mock.calls[0][0])).toContain("openlibrary.org");
    expect(unavailable).toBe(false);
    expect(results[0]).toMatchObject({ isbn: "9782070363735" });
  });

  it("réessaie une fois après un échec ou une lenteur", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new DOMException("délai dépassé", "TimeoutError"))
      .mockResolvedValueOnce(okJson(OL_PROMESSE));
    const { results, unavailable } = await searchBooks("La Promesse de l'aube", { fetchFn });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(unavailable).toBe(false);
    expect(results.length).toBeGreaterThan(0);
  });

  it("réessaie aussi après une erreur du serveur", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(okJson(OL_PROMESSE));
    expect((await searchBooks("x", { fetchFn })).unavailable).toBe(false);
  });

  it("indisponible après deux échecs, sans troisième essai", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new Error("réseau coupé");
    });
    expect(await searchBooks("x", { fetchFn })).toEqual({ results: [], unavailable: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("sans clé Google, seul Open Library est interrogé", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => okJson(OL_PROMESSE));
    await searchBooks("x", { fetchFn });
    expect(fetchFn.mock.calls.every(([url]) => String(url).includes("openlibrary.org"))).toBe(true);
  });

  it("avec une clé, Google complète la couverture manquante d'Open Library", async () => {
    const fetchFn = vi.fn<typeof fetch>(async (url) =>
      okJson(String(url).includes("googleapis.com") ? GOOGLE_SCORTA : OL_SCORTA_SANS_IMAGE),
    );
    const { results } = await searchBooks("Le Soleil des Scorta", { fetchFn, googleKey: "k" });
    expect(results.filter((r) => r.title.toLowerCase().includes("scorta"))).toHaveLength(1);
    expect(results[0]).toMatchObject({ isbn: "9782742751419", pages: 247 });
    expect(results[0].coverUrl).toContain("books.google.com");
  });

  it("Google en panne : Open Library seul, sans signaler d'indisponibilité", async () => {
    const fetchFn = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("googleapis.com") ? new Response("", { status: 429 }) : okJson(OL_PROMESSE),
    );
    const { results, unavailable } = await searchBooks("La Promesse de l'aube", { fetchFn, googleKey: "k" });
    expect(unavailable).toBe(false);
    expect(results.length).toBeGreaterThan(0);
  });

  it("indisponible seulement si les deux sources échouent", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new Error("réseau coupé");
    });
    expect(await searchBooks("x", { fetchFn, googleKey: "k" })).toEqual({ results: [], unavailable: true });
  });

  it("recherche par ISBN", () => {
    expect(openLibraryUrl("2-07-036373-2")).toContain("isbn=9782070363735");
    expect(openLibraryUrl("Siddhartha")).toContain("q=Siddhartha");
  });

  it("retrouve une couverture par ISBN", () => {
    expect(openLibraryIsbnCover("9782070363735")).toBe(
      "https://covers.openlibrary.org/b/isbn/9782070363735-M.jpg?default=false",
    );
    expect(openLibraryIsbnCover(null)).toBeNull();
  });
});

describe("guides scolaires", () => {
  it("reconnaît fiches de lecture et analyses", () => {
    for (const t of [
      "Le Soleil des Scorta de Laurent Gaudé (Fiche de lecture)",
      "Le Soleil des Scorta de Laurent Gaudé (Analyse de l'oeuvre)",
      "Les Misérables - Résumé de l'œuvre",
      "Étude de l'œuvre : Candide",
      "Profil d'une œuvre : Germinal",
    ]) {
      expect(isStudyGuide(t)).toBe(true);
    }
  });

  it("garde les vrais livres", () => {
    for (const t of ["Le Soleil des Scorta", "Analyse financière", "Les Misérables. Une anthologie", "L'Analyse du rêve"]) {
      expect(isStudyGuide(t)).toBe(false);
    }
  });

  it("les retire des résultats, sauf si on les cherche", () => {
    const list = [result({ title: "Ravage" }), result({ title: "Ravage de Barjavel (Fiche de lecture)" })];
    expect(withoutStudyGuides(list, "Ravage").map((r) => r.title)).toEqual(["Ravage"]);
    expect(withoutStudyGuides(list, "Ravage fiche de lecture")).toHaveLength(2);
  });
});
