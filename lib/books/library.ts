import { FORMATS, GENRES, genreLabel } from "./labels";
import { lastName, simplify } from "./search";

/** Où en est un livre de la bibliothèque. */
export type BookState = "en_cours" | "lu" | "pile";

/** Onglets de la bibliothèque ; "" = tous. */
export type LibraryStatus = "" | "lus" | "pile" | "en_cours" | "pretes";

export type LibrarySort = "date" | "ajout" | "note" | "auteur" | "titre" | "genre" | "serie";

export type LibraryParams = {
  q: string;
  statut: LibraryStatus;
  genre: string;
  format: string;
  coeur: boolean;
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
  created_at?: string;
  readings: LibraryReading[];
  /** Lecture en cours (au plus une). */
  current_reads?: { started_on: string } | null;
  /** Envie : acheter = pas chez moi ; pile = chez moi, pas lu. */
  wishes?: { kind: string } | null;
};

export const LIBRARY_STATUSES: ReadonlyArray<{ value: LibraryStatus; label: string }> = [
  { value: "", label: "Tous" },
  { value: "lus", label: "Lus" },
  { value: "pile", label: "Pas encore lus" },
  { value: "en_cours", label: "En cours" },
  { value: "pretes", label: "Prêtés" },
];

export const LIBRARY_SORTS: ReadonlyArray<{ value: LibrarySort; label: string }> = [
  { value: "date", label: "Année de lecture" },
  { value: "ajout", label: "Date d’ajout" },
  { value: "note", label: "Note" },
  { value: "genre", label: "Genre" },
  { value: "auteur", label: "Auteur" },
  { value: "titre", label: "Titre" },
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
  // Ancien lien « ?pretes=1 » : onglet Prêtés.
  const statut = get("pretes") === "1" ? "pretes" : get("statut");
  return {
    q: get("q").slice(0, 200),
    statut: LIBRARY_STATUSES.some((s) => s.value === statut) ? (statut as LibraryStatus) : "",
    genre: GENRES.some((g) => g.value === genre) ? genre : "",
    format: FORMATS.some((f) => f.value === format) ? format : "",
    coeur: get("coeur") === "1",
    tri: LIBRARY_SORTS.some((s) => s.value === tri) ? (tri as LibrarySort) : "date",
  };
}

/** Une recherche ou un filtre réduit la liste (l'onglet et le tri n'en sont pas). */
export function hasFilters(p: LibraryParams): boolean {
  return Boolean(p.q || p.genre || p.format || p.coeur);
}

/** Lien vers la bibliothèque avec ces réglages (valeurs par défaut omises). */
export function libraryHref(p: LibraryParams, change: Partial<LibraryParams> = {}): string {
  const next = { ...p, ...change };
  const query = new URLSearchParams();
  if (next.q) query.set("q", next.q);
  if (next.statut) query.set("statut", next.statut);
  if (next.genre) query.set("genre", next.genre);
  if (next.format) query.set("format", next.format);
  if (next.coeur) query.set("coeur", "1");
  if (next.tri !== "date") query.set("tri", next.tri);
  const text = query.toString();
  return text ? `/?${text}` : "/";
}

/**
 * Livres de la bibliothèque : tout sauf ce qui n'est que sur la liste d'achat
 * (ni lu, ni en cours, pas chez moi).
 */
export function inLibrary(book: LibraryBook): boolean {
  return book.readings.length > 0 || Boolean(book.current_reads) || book.wishes?.kind !== "acheter";
}

export function bookState(book: LibraryBook): BookState {
  if (book.current_reads) return "en_cours";
  return book.readings.length > 0 ? "lu" : "pile";
}

export function isFavorite(book: LibraryBook): boolean {
  return book.readings.some((r) => r.favorite);
}

function matchesStatus(book: LibraryBook, statut: LibraryStatus): boolean {
  switch (statut) {
    case "":
      return true;
    case "lus":
      return book.readings.length > 0;
    case "pile":
      return bookState(book) === "pile";
    case "en_cours":
      return bookState(book) === "en_cours";
    case "pretes":
      return Boolean(book.lent_to);
  }
}

/** Nombre de livres par onglet (avant recherche et filtres). */
export function statusCounts(books: readonly LibraryBook[]): Record<LibraryStatus, number> {
  const counts: Record<LibraryStatus, number> = { "": 0, lus: 0, pile: 0, en_cours: 0, pretes: 0 };
  for (const book of books) {
    for (const { value } of LIBRARY_STATUSES) if (matchesStatus(book, value)) counts[value]++;
  }
  return counts;
}

/** Clé de tri d'une lecture : année, puis date, puis date d'ajout (texte comparable). */
function readingKey(r: LibraryReading): string {
  return `${r.finished_year ?? "0000"}-${r.finished_on ?? "0000-00-00"}-${r.created_at}`;
}

function latestKey(book: LibraryBook): string {
  return book.readings.map(readingKey).sort().at(-1) ?? "";
}

/** Année de la lecture la plus récente, ou null (pas lu, ou année inconnue). */
export function latestYear(book: LibraryBook): number | null {
  return Math.max(0, ...book.readings.map((r) => r.finished_year ?? 0)) || null;
}

function bestRating(book: LibraryBook): number {
  return Math.max(0, ...book.readings.map((r) => r.rating ?? 0));
}

const collator = new Intl.Collator("fr", { sensitivity: "base" });

type Compare = (a: LibraryBook, b: LibraryBook) => number;

const byAdded: Compare = (a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "");
/** Lecture la plus récente d'abord ; les livres jamais lus ensuite, derniers ajoutés d'abord. */
const byDate: Compare = (a, b) => latestKey(b).localeCompare(latestKey(a)) || byAdded(a, b);
const byTitle: Compare = (a, b) => collator.compare(a.title, b.title);

const COMPARE: Record<LibrarySort, Compare> = {
  date: byDate,
  ajout: (a, b) => byAdded(a, b) || byTitle(a, b),
  note: (a, b) => bestRating(b) - bestRating(a) || byDate(a, b),
  auteur: (a, b) => {
    // Sans auteur : en fin de liste.
    if (!a.author !== !b.author) return a.author ? -1 : 1;
    return collator.compare(lastName(a.author), lastName(b.author)) || byTitle(a, b);
  },
  titre: byTitle,
  genre: byDate,
  serie: (a, b) => {
    // Séries par nom puis par tome ; les livres hors série ensuite, par date.
    if (!a.series !== !b.series) return a.series ? -1 : 1;
    if (!a.series || !b.series) return byDate(a, b);
    return (
      collator.compare(a.series, b.series) ||
      (a.series_index ?? Infinity) - (b.series_index ?? Infinity) ||
      byTitle(a, b)
    );
  },
};

/** Onglet, recherche, filtres (genre, format, coups de cœur), puis tri. */
export function filterLibrary(books: readonly LibraryBook[], p: LibraryParams): LibraryBook[] {
  const words = p.q.split(/\s+/).map(simplify).filter(Boolean);

  const kept = books.filter((book) => {
    if (!matchesStatus(book, p.statut)) return false;
    const haystack = simplify(`${book.title} ${book.author ?? ""} ${book.series ?? ""}`);
    if (!words.every((w) => haystack.includes(w))) return false;
    if (p.genre && book.genre !== p.genre) return false;
    if (p.format && !book.readings.some((r) => r.format === p.format)) return false;
    if (p.coeur && !isFavorite(book)) return false;
    return true;
  });

  return [...kept].sort(COMPARE[p.tri]);
}

export type LibraryGroup = {
  key: string;
  /** Titre de l'étagère ; null = une seule étagère sans titre. */
  label: string | null;
  /** Grand titre (année) plutôt que titre courant. */
  large?: boolean;
  books: LibraryBook[];
};

/**
 * Étagères : par année de lecture (en cours d'abord, pas encore lus à la fin),
 * par genre, ou une seule. Les livres gardent l'ordre du tri.
 */
export function groupLibrary(sorted: readonly LibraryBook[], tri: LibrarySort): LibraryGroup[] {
  if (tri === "date") {
    const groups = new Map<string, LibraryGroup>();
    const add = (key: string, label: string, book: LibraryBook, large = false) => {
      if (!groups.has(key)) groups.set(key, { key, label, large, books: [] });
      groups.get(key)!.books.push(book);
    };
    for (const book of sorted) {
      const state = bookState(book);
      const year = latestYear(book);
      if (state === "en_cours") add("en-cours", "En cours", book);
      else if (state === "pile") add("pile", "Pas encore lus", book);
      else if (year) add(String(year), String(year), book, true);
      else add("inconnue", "Date inconnue", book, true);
    }
    const rank = (g: LibraryGroup) =>
      g.key === "en-cours" ? Infinity : g.key === "pile" ? -2 : g.key === "inconnue" ? -1 : Number(g.key);
    return [...groups.values()].sort((a, b) => rank(b) - rank(a));
  }

  if (tri === "genre") {
    const groups = new Map<string, LibraryGroup>();
    for (const book of sorted) {
      const genre = book.genre ?? "";
      if (!groups.has(genre)) {
        groups.set(genre, { key: genre || "sans-genre", label: genreLabel(genre) ?? "Sans genre", books: [] });
      }
      groups.get(genre)!.books.push(book);
    }
    // Ordre alphabétique des genres, « Sans genre » à la fin.
    return [...groups.entries()]
      .sort(([a, ga], [b, gb]) => (!a !== !b ? (a ? -1 : 1) : collator.compare(ga.label!, gb.label!)))
      .map(([, g]) => g);
  }

  return sorted.length > 0 ? [{ key: "tous", label: null, books: [...sorted] }] : [];
}
