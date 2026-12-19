import type { BookFormat, BookSource, Database, Genre, WishKind } from "@/lib/supabase/database.types";
import { isCoverMotif } from "@/lib/covers/motifs";
import { normalizeIsbn } from "./isbn";
import { openLibraryIsbnCover } from "./search";
import { FORMATS, GENRES } from "./labels";

type BookRow = Database["public"]["Tables"]["books"]["Row"];
type ReadingRow = Database["public"]["Tables"]["readings"]["Row"];

export type DateMode = "complete" | "annee" | "inconnue";
export type CoverChoice = "dessinee" | "image";
/** Ajout d'un livre (« + ») : lu, en cours, chez moi pas encore lu, ou à acheter. */
export type ReadingStatus = "lu" | "en_cours" | "pile" | "acheter";

const READING_STATUS_VALUES: readonly ReadingStatus[] = ["lu", "en_cours", "pile", "acheter"];

/** Valeurs du formulaire, telles que saisies (texte), pour pouvoir les réafficher. */
export type BookFormValues = {
  title: string;
  author: string;
  genre: string;
  pages: string;
  /** Série et numéro du tome (facultatifs). */
  series: string;
  seriesIndex: string;
  /** Image trouvée (recherche ou ISBN), proposée à côté de la couverture dessinée. */
  coverCandidate: string;
  /** Couverture retenue : dessinée par défaut. */
  coverChoice: CoverChoice;
  /** Gravure de la couverture dessinée ; vide = choisie automatiquement. */
  coverMotif: string;
  readingStatus: ReadingStatus;
  format: string;
  dateMode: DateMode;
  finishedOn: string;
  finishedYear: string;
  rating: string;
  favorite: boolean;
  comment: string;
  /** Champs cachés : d'où vient le livre (recherche ou saisie manuelle). */
  isbn: string;
  source: string;
  sourceId: string;
  /** Envies : à acheter (je ne l'ai pas) ou pile (je l'ai, pas encore lu), et une note libre. */
  wishKind: WishKind;
  wishNote: string;
};

export type BookFormField = keyof BookFormValues;
export type BookFormErrors = Partial<Record<BookFormField, string>>;

export type ParsedBook = {
  book: {
    title: string;
    author: string | null;
    genre: Genre | null;
    pages: number | null;
    series: string | null;
    series_index: number | null;
    cover_url: string | null;
    cover_motif: string | null;
    isbn: string | null;
    source: BookSource;
    source_id: string | null;
  };
  reading: {
    format: BookFormat | null;
    finished_on: string | null;
    finished_year: number | null;
    rating: number | null;
    favorite: boolean;
    comment: string | null;
  };
};

export const EMPTY_BOOK_FORM: BookFormValues = {
  title: "",
  author: "",
  genre: "",
  pages: "",
  series: "",
  seriesIndex: "",
  coverCandidate: "",
  coverChoice: "dessinee",
  coverMotif: "",
  readingStatus: "lu",
  format: "",
  dateMode: "complete",
  finishedOn: "",
  finishedYear: "",
  rating: "",
  favorite: false,
  comment: "",
  isbn: "",
  source: "manual",
  sourceId: "",
  wishKind: "acheter",
  wishNote: "",
};

const SOURCES: readonly BookSource[] = ["openlibrary", "google", "manual"];

const MIN_YEAR = 1900;

export function valuesFromFormData(fd: FormData): BookFormValues {
  const text = (name: string) => String(fd.get(name) ?? "");
  const mode = text("dateMode");
  return {
    title: text("title"),
    author: text("author"),
    genre: text("genre"),
    pages: text("pages"),
    series: text("series"),
    seriesIndex: text("seriesIndex"),
    coverCandidate: text("coverCandidate"),
    coverChoice: text("coverChoice") === "image" ? "image" : "dessinee",
    coverMotif: text("coverMotif"),
    readingStatus: READING_STATUS_VALUES.find((s) => s === text("readingStatus")) ?? "lu",
    format: text("format"),
    dateMode: mode === "annee" || mode === "inconnue" ? mode : "complete",
    finishedOn: text("finishedOn"),
    finishedYear: text("finishedYear"),
    rating: text("rating"),
    favorite: fd.get("favorite") === "on",
    comment: text("comment"),
    isbn: text("isbn"),
    source: text("source"),
    sourceId: text("sourceId"),
    wishKind: text("wishKind") === "pile" ? "pile" : "acheter",
    wishNote: text("wishNote"),
  };
}

/** Valeurs de départ du formulaire de modification. */
export function valuesFromRecord(book: BookRow, reading: ReadingRow | null): BookFormValues {
  const dateMode: DateMode = reading?.finished_on
    ? "complete"
    : reading?.finished_year
      ? "annee"
      : "inconnue";
  return {
    title: book.title,
    author: book.author ?? "",
    genre: book.genre ?? "",
    pages: book.pages?.toString() ?? "",
    series: book.series ?? "",
    seriesIndex: book.series_index?.toString() ?? "",
    // Image enregistrée, sinon celle d'Open Library pour cet ISBN (proposée si elle existe).
    coverCandidate: book.cover_url ?? openLibraryIsbnCover(book.isbn) ?? "",
    coverChoice: book.cover_url ? "image" : "dessinee",
    coverMotif: book.cover_motif ?? "",
    readingStatus: "lu",
    format: reading?.format ?? "",
    dateMode,
    finishedOn: reading?.finished_on ?? "",
    finishedYear: reading?.finished_year?.toString() ?? "",
    rating: reading?.rating?.toString() ?? "",
    favorite: reading?.favorite ?? false,
    comment: reading?.comment ?? "",
    isbn: book.isbn ?? "",
    source: book.source ?? "manual",
    sourceId: book.source_id ?? "",
    wishKind: "acheter",
    wishNote: "",
  };
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

type Parsed<T> = { ok: true; data: T } | { ok: false; errors: BookFormErrors };

const clean = (s: string) => s.trim();
const orNull = (s: string) => (clean(s) === "" ? null : clean(s));

/** Vérifie la saisie complète (livre + lecture). Seul le titre est obligatoire. */
export function parseBookForm(values: BookFormValues, currentYear: number): Parsed<ParsedBook> {
  const book = parseBookPart(values);
  const reading = parseReadingPart(values, currentYear);
  if (!book.ok || !reading.ok) {
    return { ok: false, errors: { ...(book.ok ? {} : book.errors), ...(reading.ok ? {} : reading.errors) } };
  }
  return { ok: true, data: { book: book.data, reading: reading.data } };
}

/** Partie « livre » : titre, auteur, genre, pages, couverture, origine. */
export function parseBookPart(values: BookFormValues): Parsed<ParsedBook["book"]> {
  const errors: BookFormErrors = {};

  const title = clean(values.title);
  if (!title) errors.title = "Le titre est obligatoire.";
  else if (title.length > 500) errors.title = "Le titre est trop long (500 caractères au plus).";

  const author = orNull(values.author);
  if (author && author.length > 300) errors.author = "Le nom de l’auteur est trop long.";

  const genre = orNull(values.genre);
  if (genre && !GENRES.some((g) => g.value === genre)) errors.genre = "Genre inconnu.";

  let pages: number | null = null;
  if (clean(values.pages)) {
    pages = Number(clean(values.pages));
    if (!Number.isInteger(pages) || pages < 1 || pages > 99999) {
      errors.pages = "Indiquez un nombre de pages entier, entre 1 et 99 999.";
    }
  }

  const series = orNull(values.series);
  if (series && series.length > 300) errors.series = "Le nom de la série est trop long.";
  let seriesIndex: number | null = null;
  const rawIndex = clean(values.seriesIndex).replace(",", ".");
  if (rawIndex) {
    seriesIndex = Number(rawIndex);
    if (!/^\d{1,4}(\.\d)?$/.test(rawIndex) || seriesIndex <= 0) {
      errors.seriesIndex = "Indiquez un numéro de tome (ex. 2 ou 2,5).";
    } else if (!series) {
      errors.seriesIndex = "Indiquez aussi le nom de la série.";
    }
  }

  // cover_url vide = couverture dessinée ; rempli seulement si l'image est choisie.
  const coverUrl = values.coverChoice === "image" ? orNull(values.coverCandidate) : null;
  if (values.coverChoice === "image") {
    let valid = false;
    try {
      valid = coverUrl !== null && new URL(coverUrl).protocol === "https:" && coverUrl.length <= 2000;
    } catch {}
    if (!valid) errors.coverChoice = "Cette image n’est pas utilisable : choisissez la couverture dessinée.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  // Champs cachés : valeurs inattendues ignorées plutôt que signalées.
  const source = SOURCES.find((src) => src === values.source) ?? "manual";
  const sourceId = source === "manual" ? null : orNull(values.sourceId)?.slice(0, 200) ?? null;

  return {
    ok: true,
    data: {
      title,
      author,
      genre: genre as Genre | null,
      pages,
      series,
      series_index: series ? seriesIndex : null,
      cover_url: coverUrl,
      // Gravure inconnue (catalogue modifié depuis) : retour au choix automatique.
      cover_motif: isCoverMotif(values.coverMotif) ? values.coverMotif : null,
      isbn: normalizeIsbn(values.isbn),
      source,
      source_id: sourceId,
    },
  };
}

/** Partie « lecture » : date de fin, format, note, coup de cœur, commentaire. */
export function parseReadingPart(values: BookFormValues, currentYear: number): Parsed<ParsedBook["reading"]> {
  const errors: BookFormErrors = {};
  const maxYear = currentYear + 1;

  const format = orNull(values.format);
  if (format && !FORMATS.some((f) => f.value === format)) errors.format = "Format inconnu.";

  let finishedOn: string | null = null;
  let finishedYear: number | null = null;
  if (values.dateMode === "complete") {
    const date = clean(values.finishedOn);
    if (!date) {
      errors.finishedOn = "Choisissez la date, ou « Année seule » ou « Inconnue ».";
    } else if (!isValidIsoDate(date)) {
      errors.finishedOn = "Date invalide.";
    } else {
      const year = Number(date.slice(0, 4));
      if (year < MIN_YEAR || year > maxYear) {
        errors.finishedOn = `La date doit être entre ${MIN_YEAR} et ${maxYear}.`;
      } else {
        finishedOn = date;
        finishedYear = year;
      }
    }
  } else if (values.dateMode === "annee") {
    const raw = clean(values.finishedYear);
    const year = Number(raw);
    if (!raw) {
      errors.finishedYear = "Indiquez l’année, ou choisissez « Inconnue ».";
    } else if (!Number.isInteger(year) || year < MIN_YEAR || year > maxYear) {
      errors.finishedYear = `Indiquez une année entre ${MIN_YEAR} et ${maxYear}.`;
    } else {
      finishedYear = year;
    }
  }

  let rating: number | null = null;
  if (values.rating) {
    rating = Number(values.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "La note va de 1 à 5.";
  }

  const comment = orNull(values.comment);
  if (comment && comment.length > 5000) errors.comment = "Le commentaire est trop long (5 000 caractères au plus).";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      format: format as BookFormat | null,
      finished_on: finishedOn,
      finished_year: finishedYear,
      rating,
      favorite: values.favorite,
      comment,
    },
  };
}

/** Partie « envie » : à acheter ou pas encore lu, note facultative. */
export function parseWishPart(values: BookFormValues): Parsed<{ kind: WishKind; note: string | null }> {
  const note = orNull(values.wishNote);
  if (note && note.length > 2000) {
    return { ok: false, errors: { wishNote: "La note est trop longue (2 000 caractères au plus)." } };
  }
  return { ok: true, data: { kind: values.wishKind === "pile" ? "pile" : "acheter", note } };
}
