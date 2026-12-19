import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EMPTY_BOOK_FORM,
  parseBookForm,
  parseBookPart,
  parseReadingPart,
  parseWishPart,
  valuesFromFormData,
  valuesFromRecord,
  type BookFormValues,
} from "@/lib/books/form";
import { finishedLabel } from "@/lib/books/display";
import { FORMATS, GENRES } from "@/lib/books/labels";

const YEAR = 2026;
const form = (over: Partial<BookFormValues>): BookFormValues => ({ ...EMPTY_BOOK_FORM, ...over });

describe("parseBookForm", () => {
  it("accepte un livre avec seulement un titre (date inconnue)", () => {
    const result = parseBookForm(form({ title: "  Ravage  ", dateMode: "inconnue" }), YEAR);
    expect(result).toEqual({
      ok: true,
      data: {
        book: { title: "Ravage", author: null, genre: null, pages: null, series: null, series_index: null, cover_url: null, cover_motif: null, isbn: null, source: "manual", source_id: null },
        reading: { format: null, finished_on: null, finished_year: null, rating: null, favorite: false, comment: null },
      },
    });
  });

  it("exige le titre", () => {
    const result = parseBookForm(form({ title: "   ", dateMode: "inconnue" }), YEAR);
    expect(result).toEqual({ ok: false, errors: { title: "Le titre est obligatoire." } });
  });

  it("date complète : remplit aussi l'année", () => {
    const result = parseBookForm(form({ title: "A", finishedOn: "2025-03-01" }), YEAR);
    expect(result.ok && result.data.reading).toMatchObject({ finished_on: "2025-03-01", finished_year: 2025 });
  });

  it("date complète : refuse une date vide ou impossible", () => {
    expect(parseBookForm(form({ title: "A" }), YEAR)).toMatchObject({ ok: false, errors: { finishedOn: expect.any(String) } });
    expect(parseBookForm(form({ title: "A", finishedOn: "2025-02-30" }), YEAR)).toMatchObject({
      ok: false,
      errors: { finishedOn: "Date invalide." },
    });
    expect(parseBookForm(form({ title: "A", finishedOn: "2030-01-01" }), YEAR).ok).toBe(false);
  });

  it("année seule : garde l'année, sans date", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "annee", finishedYear: "2023", finishedOn: "2025-03-01" }), YEAR);
    expect(result.ok && result.data.reading).toMatchObject({ finished_on: null, finished_year: 2023 });
  });

  it("année seule : refuse vide, hors bornes ou non entière", () => {
    for (const finishedYear of ["", "1850", "2028", "2024.5", "abc"]) {
      expect(parseBookForm(form({ title: "A", dateMode: "annee", finishedYear }), YEAR).ok).toBe(false);
    }
  });

  it("inconnue : ignore une date saisie avant de changer d'avis", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "inconnue", finishedOn: "2025-03-01", finishedYear: "2025" }), YEAR);
    expect(result.ok && result.data.reading).toMatchObject({ finished_on: null, finished_year: null });
  });

  it("vérifie pages, note, genre, format et image", () => {
    const result = parseBookForm(
      form({ title: "A", dateMode: "inconnue", pages: "0", rating: "6", genre: "horreur", format: "kindle", coverChoice: "image", coverCandidate: "http://x.fr/a.jpg" }),
      YEAR,
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(["coverChoice", "format", "genre", "pages", "rating"]);
  });

  it("convertit tous les champs remplis", () => {
    const result = parseBookForm(
      form({
        title: "Anna Karénine", author: "Léon Tolstoï", genre: "classique", pages: "864",
        coverCandidate: "https://covers.example/a.jpg", coverChoice: "image", format: "papier", finishedOn: "2026-01-10",
        rating: "5", favorite: true, comment: "Magnifique",
      }),
      YEAR,
    );
    expect(result).toEqual({
      ok: true,
      data: {
        book: {
          title: "Anna Karénine", author: "Léon Tolstoï", genre: "classique", pages: 864, series: null, series_index: null, cover_url: "https://covers.example/a.jpg", cover_motif: null,
          isbn: null, source: "manual", source_id: null,
        },
        reading: { format: "papier", finished_on: "2026-01-10", finished_year: 2026, rating: 5, favorite: true, comment: "Magnifique" },
      },
    });
  });
});

describe("parseBookPart / parseReadingPart", () => {
  it("la lecture seule n'exige pas de titre (relecture)", () => {
    const result = parseReadingPart(form({ finishedYear: "2024", dateMode: "annee", rating: "4" }), YEAR);
    expect(result).toEqual({
      ok: true,
      data: { format: null, finished_on: null, finished_year: 2024, rating: 4, favorite: false, comment: null },
    });
  });

  it("le livre seul ignore la date de lecture", () => {
    const result = parseBookPart(form({ title: "Ravage", dateMode: "complete", finishedOn: "" }));
    expect(result.ok && result.data.title).toBe("Ravage");
  });
});

describe("parseWishPart", () => {
  it("à acheter par défaut, note facultative", () => {
    expect(parseWishPart(form({}))).toEqual({ ok: true, data: { kind: "acheter", note: null } });
    expect(parseWishPart(form({ wishKind: "acheter", wishNote: " Offert par Léa " }))).toEqual({
      ok: true,
      data: { kind: "acheter", note: "Offert par Léa" },
    });
  });

  it("refuse une note trop longue", () => {
    expect(parseWishPart(form({ wishNote: "a".repeat(2001) })).ok).toBe(false);
  });
});

describe("parseBookForm : couverture", () => {
  const candidate = "https://covers.openlibrary.org/b/id/1-M.jpg?default=false";

  it("couverture dessinée par défaut, même si une image a été trouvée", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "inconnue", coverCandidate: candidate }), YEAR);
    expect(result.ok && result.data.book.cover_url).toBeNull();
  });

  it("enregistre l'image seulement si elle est choisie", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "inconnue", coverCandidate: candidate, coverChoice: "image" }), YEAR);
    expect(result.ok && result.data.book.cover_url).toBe(candidate);
  });

  it("refuse le choix « Image » sans image", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "inconnue", coverChoice: "image" }), YEAR);
    expect(result.ok).toBe(false);
  });
});

describe("parseBookForm : origine du livre", () => {
  it("garde la source et l'ISBN d'un livre trouvé par la recherche", () => {
    const result = parseBookForm(
      form({ title: "A", dateMode: "inconnue", isbn: "2070363732", source: "openlibrary", sourceId: "/works/OL1W" }),
      YEAR,
    );
    expect(result.ok && result.data.book).toMatchObject({ isbn: "9782070363735", source: "openlibrary", source_id: "/works/OL1W" });
  });

  it("ignore une source ou un ISBN inattendus", () => {
    const result = parseBookForm(form({ title: "A", dateMode: "inconnue", isbn: "123", source: "pirate", sourceId: "x" }), YEAR);
    expect(result.ok && result.data.book).toMatchObject({ isbn: null, source: "manual", source_id: null });
  });
});

describe("valuesFromFormData / valuesFromRecord", () => {
  it("lit le formulaire, coup de cœur compris", () => {
    const fd = new FormData();
    fd.set("title", "A");
    fd.set("dateMode", "annee");
    fd.set("favorite", "on");
    expect(valuesFromFormData(fd)).toMatchObject({ title: "A", dateMode: "annee", favorite: true, author: "" });
  });

  it("retrouve le mode de date depuis la base", () => {
    const book = { id: "b", user_id: "u", title: "A", author: null, genre: null, pages: null, cover_url: null, isbn: null, source: null, source_id: null, series: null, series_index: null, cover_motif: null, lent_to: null, lent_on: null, created_at: "", updated_at: "" };
    const reading = { id: "r", user_id: "u", book_id: "b", format: null, finished_on: null, finished_year: null, rating: null, favorite: false, comment: null, created_at: "", updated_at: "" };
    expect(valuesFromRecord(book, { ...reading, finished_on: "2025-03-01", finished_year: 2025 }).dateMode).toBe("complete");
    expect(valuesFromRecord(book, { ...reading, finished_year: 2025 }).dateMode).toBe("annee");
    expect(valuesFromRecord(book, reading).dateMode).toBe("inconnue");
  });

  it("propose l'image enregistrée, sinon celle de l'ISBN", () => {
    const book = { id: "b", user_id: "u", title: "A", author: null, genre: null, pages: null, cover_url: null, isbn: null, source: null, source_id: null, series: null, series_index: null, cover_motif: null, lent_to: null, lent_on: null, created_at: "", updated_at: "" };
    expect(valuesFromRecord({ ...book, cover_url: "https://x/a.jpg" }, null)).toMatchObject({ coverCandidate: "https://x/a.jpg", coverChoice: "image" });
    expect(valuesFromRecord({ ...book, isbn: "9782070363735" }, null)).toMatchObject({
      coverCandidate: "https://covers.openlibrary.org/b/isbn/9782070363735-M.jpg?default=false",
      coverChoice: "dessinee",
    });
    expect(valuesFromRecord(book, null)).toMatchObject({ coverCandidate: "", coverChoice: "dessinee" });
  });
});

describe("finishedLabel", () => {
  it("affiche les trois cas en français", () => {
    expect(finishedLabel({ finished_on: "2025-03-01", finished_year: 2025 })).toBe("Lu le 1er mars 2025");
    expect(finishedLabel({ finished_on: "2025-03-12", finished_year: 2025 })).toBe("Lu le 12 mars 2025");
    expect(finishedLabel({ finished_on: null, finished_year: 2023 })).toBe("Lu en 2023");
    expect(finishedLabel({ finished_on: null, finished_year: null })).toBe("Date de lecture inconnue");
  });
});

describe("listes fixes", () => {
  const sql = readFileSync(join(process.cwd(), "supabase/migrations/0001_init.sql"), "utf-8");
  const checkList = (column: string) => {
    const match = sql.match(new RegExp(`${column}\\s+text[^\\n]*check \\(${column} in \\(([\\s\\S]*?)\\)\\)`));
    if (!match) throw new Error(`liste ${column} introuvable`);
    return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  };

  it("les genres et formats correspondent à la base", () => {
    expect(GENRES.map((g) => g.value)).toEqual(checkList("genre"));
    expect(FORMATS.map((f) => f.value)).toEqual(checkList("format"));
  });
});
