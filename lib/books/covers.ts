import { normalizeIsbn } from "./isbn";
import { lastName, olCover, openLibraryIsbnCover, searchBooks, titleMatch, USER_AGENT, type SearchResult } from "./search";

const TIMEOUT_MS = 5000;
const MAX_COVERS = 12;

type Fetch = typeof fetch;

type OlEditionEntry = { covers?: number[]; languages?: { key?: string }[] };

/** Couvertures des éditions d'une œuvre Open Library, éditions françaises d'abord. */
export function editionCovers(json: unknown): string[] {
  const entries = (json as { entries?: OlEditionEntry[] })?.entries ?? [];
  const french = (e: OlEditionEntry) => Boolean(e.languages?.some((l) => l.key === "/languages/fre"));
  return [...entries]
    .sort((a, b) => Number(french(b)) - Number(french(a)))
    .flatMap((e) => (e.covers ?? []).filter((id) => id > 0).slice(0, 1))
    .map((id) => olCover(id)!);
}

/** Résultats qui parlent bien de ce livre : titre proche, et même auteur s'il est connu. */
export function sameBook(results: readonly SearchResult[], title: string, author: string | null): SearchResult[] {
  return results.filter(
    (r) => titleMatch(r.title, title) > 0 && (!author || !r.author || lastName(r.author) === lastName(author)),
  );
}

/** Sans doublon, dans l'ordre, au plus `MAX_COVERS`. */
export function uniqueCovers(urls: readonly (string | null | undefined)[]): string[] {
  return [...new Set(urls.filter((u): u is string => Boolean(u)))].slice(0, MAX_COVERS);
}

/**
 * Plusieurs couvertures possibles pour un livre : celle de son ISBN, celles des
 * résultats de recherche (Open Library, Google Books) qui lui correspondent, puis
 * celles des autres éditions de l'œuvre sur Open Library.
 */
export async function findCovers(
  book: { title: string; author: string | null; isbn: string | null },
  options: { googleKey?: string; fetchFn?: Fetch } = {},
): Promise<string[]> {
  const title = book.title.trim();
  if (!title) return [];
  const fetchFn = options.fetchFn ?? fetch;
  const author = book.author?.trim() || null;

  const { results } = await searchBooks(`${title} ${author ?? ""}`.trim(), options);
  const matching = sameBook(results, title, author);

  const work = matching.find((r) => r.source === "openlibrary")?.sourceId;
  let editions: string[] = [];
  if (work?.startsWith("/works/")) {
    try {
      const response = await fetchFn(`https://openlibrary.org${work}/editions.json?limit=50`, {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) editions = editionCovers(await response.json());
    } catch {
      // Les autres éditions sont un bonus : on garde ce qu'on a.
    }
  }

  return uniqueCovers([openLibraryIsbnCover(normalizeIsbn(book.isbn)), ...matching.map((r) => r.coverUrl), ...editions]);
}
