import { FORMATS, GENRES } from "./labels";
import { lastName, simplify } from "./search";

export type LibrarySort = "date" | "note" | "auteur" | "serie";

export type LibraryParams = {
  q: string;
  genre: string;
  format: string;
  coeur: boolean;
  /** Seulement les livres prêtés. */
  pretes: boolean;
  tri: LibrarySort;
};

export type LibraryReading = {
  finished_on: string | null;
  finished_year: number | null;
  rating: number | null;
  favorite: boolean;
  format: string | null;
  created_at: string;
};

export type LibraryBook = {
  id: string;
  title: string;
  author: string | null;
  cover_url: string | null;
  genre: string | null;
  cover_motif?: string | null;
  series?: string | null;
  series_index?: number | null;
  lent_to?: string | null;
  readings: LibraryReading[];
};

export const LIBRARY_SORTS: ReadonlyArray<{ value: LibrarySort; label: string }> = [
  { value: "date", label: "Date de lecture" },
  { value: "note", label: "Note" },
  { value: "auteur", label: "Auteur" },
  { value: "serie", label: "Série" },
];

type Query = Record<string, string | string[] | undefined>;

/** Filtres lus dans l'URL ; une valeur inconnue est ignorée. */
export function parseLibraryParams(query: Query): LibraryParams {
  const get = (key: string) => {
    const value = query[key];
    return ((Array.isArray(value) ? value[0] : value) ?? "").trim();
  };
  const genre = get("genre");
  const format = get("format");
  const tri = get("tri");
  return {
    q: get("q").slice(0, 200),
    genre: GENRES.some((g) => g.value === genre) ? genre : "",
    format: FORMATS.some((f) => f.value === format) ? format : "",
    coeur: get("coeur") === "1",
    pretes: get("pretes") === "1",
    tri: LIBRARY_SORTS.some((s) => s.value === tri) ? (tri as LibrarySort) : "date",
  };
}

export function hasFilters(p: LibraryParams): boolean {
  return Boolean(p.q || p.genre || p.format || p.coeur || p.pretes);
}

/** Clé de tri d'une lecture : année, puis date, puis date d'ajout (texte comparable). */
function readingKey(r: LibraryReading): string {
  return `${r.finished_year ?? "0000"}-${r.finished_on ?? "0000-00-00"}-${r.created_at}`;
}

function latestKey(book: LibraryBook): string {
  return book.readings.map(readingKey).sort().at(-1) ?? "";
}

function bestRating(book: LibraryBook): number {
  return Math.max(0, ...book.readings.map((r) => r.rating ?? 0));
}

const collator = new Intl.Collator("fr", { sensitivity: "base" });

/** Filtre (texte, genre, format, coups de cœur) puis trie la bibliothèque. */
export function filterLibrary(books: readonly LibraryBook[], p: LibraryParams): LibraryBook[] {
  const words = p.q.split(/\s+/).map(simplify).filter(Boolean);

  const kept = books.filter((book) => {
    const haystack = simplify(`${book.title} ${book.author ?? ""} ${book.series ?? ""}`);
    if (!words.every((w) => haystack.includes(w))) return false;
    if (p.genre && book.genre !== p.genre) return false;
    if (p.format && !book.readings.some((r) => r.format === p.format)) return false;
    if (p.coeur && !book.readings.some((r) => r.favorite)) return false;
    if (p.pretes && !book.lent_to) return false;
    return true;
  });

  const byDate = (a: LibraryBook, b: LibraryBook) => latestKey(b).localeCompare(latestKey(a));
  const compare = {
    date: byDate,
    note: (a: LibraryBook, b: LibraryBook) => bestRating(b) - bestRating(a) || byDate(a, b),
    auteur: (a: LibraryBook, b: LibraryBook) => {
      // Sans auteur : en fin de liste.
      if (!a.author !== !b.author) return a.author ? -1 : 1;
      return collator.compare(lastName(a.author), lastName(b.author)) || collator.compare(a.title, b.title);
    },
    serie: (a: LibraryBook, b: LibraryBook) => {
      // Séries par nom puis par tome ; les livres hors série ensuite, par date.
      if (!a.series !== !b.series) return a.series ? -1 : 1;
      if (!a.series || !b.series) return byDate(a, b);
      return (
        collator.compare(a.series, b.series) ||
        (a.series_index ?? Infinity) - (b.series_index ?? Infinity) ||
        collator.compare(a.title, b.title)
      );
    },
  }[p.tri];

  return [...kept].sort(compare);
}
