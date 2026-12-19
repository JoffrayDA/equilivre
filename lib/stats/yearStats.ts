import { genreLabel } from "@/lib/books/labels";

export type BilanReading = {
  id: string;
  finished_on: string | null;
  finished_year: number | null;
  rating: number | null;
  favorite: boolean;
  book: {
    id: string;
    title: string;
    author: string | null;
    genre: string | null;
    pages: number | null;
    cover_url: string | null;
    cover_motif?: string | null;
  };
};

export type YearStats = {
  year: number;
  books: number;
  pages: number;
  /** Lectures dont le nombre de pages est inconnu (non comptées dans `pages`). */
  pagesUnknown: number;
  /** Lectures par mois, janvier à décembre (date complète seulement). */
  perMonth: number[];
  /** Lectures avec l'année seule : hors du graphique par mois. */
  monthUnknown: number;
  genres: { label: string; count: number }[];
  /** Auteur lu au moins deux fois dans l'année, sinon null. */
  topAuthor: { name: string; count: number } | null;
  /** Les mieux notées (4 ou 5 étoiles), meilleures d'abord, 3 au plus. */
  bestRated: BilanReading[];
  favorites: BilanReading[];
  /** Livres lus l'année précédente (null s'il n'y en a aucun). */
  previousBooks: number | null;
};

/** Années ayant au moins une lecture datée, de la plus récente à la plus ancienne. */
export function bilanYears(readings: readonly BilanReading[]): number[] {
  return [...new Set(readings.map((r) => r.finished_year).filter((y): y is number => y !== null))].sort((a, b) => b - a);
}

export function yearStats(readings: readonly BilanReading[], year: number): YearStats {
  const inYear = readings.filter((r) => r.finished_year === year);
  const previous = readings.filter((r) => r.finished_year === year - 1).length;

  const perMonth = Array<number>(12).fill(0);
  for (const r of inYear) if (r.finished_on) perMonth[Number(r.finished_on.slice(5, 7)) - 1]++;

  const count = <K,>(keys: K[]) => {
    const map = new Map<K, number>();
    for (const k of keys) map.set(k, (map.get(k) ?? 0) + 1);
    return [...map];
  };

  const genres = count(inYear.map((r) => genreLabel(r.book.genre) ?? "Genre non précisé"))
    .map(([label, n]) => ({ label, count: n }))
    // Plus lus d'abord ; « non précisé » toujours en dernier.
    .sort((a, b) => Number(a.label === "Genre non précisé") - Number(b.label === "Genre non précisé") || b.count - a.count || a.label.localeCompare(b.label, "fr"));

  const authors = count(inYear.map((r) => r.book.author?.trim()).filter((a): a is string => Boolean(a)))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
  const topAuthor = authors[0] && authors[0][1] >= 2 ? { name: authors[0][0], count: authors[0][1] } : null;

  const bestRated = inYear
    .filter((r) => (r.rating ?? 0) >= 4)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.finished_on ?? "").localeCompare(a.finished_on ?? ""))
    .slice(0, 3);

  return {
    year,
    books: inYear.length,
    pages: inYear.reduce((sum, r) => sum + (r.book.pages ?? 0), 0),
    pagesUnknown: inYear.filter((r) => !r.book.pages).length,
    perMonth,
    monthUnknown: inYear.filter((r) => !r.finished_on).length,
    genres,
    topAuthor,
    bestRated,
    favorites: inYear.filter((r) => r.favorite),
    previousBooks: previous > 0 ? previous : null,
  };
}
