import { EMPTY_BOOK_FORM, type BookFormValues } from "./form";
import { GENRES } from "./labels";
import type { SearchResult } from "./search";
import { guessSeries } from "./series";

/** Paramètres d'URL qui ouvrent le formulaire prérempli avec un résultat de recherche. */
export function prefillQuery(result: SearchResult): string {
  const params = new URLSearchParams({ titre: result.title, source: result.source, ref: result.sourceId });
  if (result.author) params.set("auteur", result.author);
  if (result.pages) params.set("pages", String(result.pages));
  if (result.genre) params.set("genre", result.genre);
  if (result.coverUrl) params.set("couverture", result.coverUrl);
  if (result.isbn) params.set("isbn", result.isbn);
  return params.toString();
}

type Query = Record<string, string | string[] | undefined>;

/** Valeurs de départ du formulaire d'ajout, lues dans l'URL (tout est revérifié à l'envoi). */
export function valuesFromQuery(query: Query): BookFormValues {
  const get = (key: string) => {
    const value = query[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const cover = get("couverture");
  const genre = get("genre");
  const title = get("titre").slice(0, 500);
  const guessed = guessSeries(title);
  return {
    ...EMPTY_BOOK_FORM,
    title,
    series: guessed?.series ?? "",
    seriesIndex: guessed ? String(guessed.index) : "",
    author: get("auteur").slice(0, 300),
    pages: /^\d{1,5}$/.test(get("pages")) ? get("pages") : "",
    genre: GENRES.some((g) => g.value === genre) ? genre : "",
    coverCandidate: cover.startsWith("https://") ? cover : "",
    coverChoice: "dessinee",
    isbn: get("isbn"),
    source: get("source") || "manual",
    sourceId: get("ref"),
  };
}
