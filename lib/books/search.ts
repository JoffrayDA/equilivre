import type { Genre } from "@/lib/supabase/database.types";
import { guessGenre } from "./genreGuess";
import { normalizeIsbn } from "./isbn";

export type SearchResult = {
  source: "openlibrary" | "google";
  sourceId: string;
  title: string;
  author: string | null;
  pages: number | null;
  isbn: string | null;
  coverUrl: string | null;
  genre: Genre | null;
  /** 2 = édition française, 1 = l'œuvre existe en français, 0 = autre. */
  french: 0 | 1 | 2;
};

/** Délai par essai ; un échec ou un dépassement déclenche un second essai. */
const TIMEOUT_MS = 5000;
const MAX_RESULTS = 20;
export const USER_AGENT = "Equilivre/0.1 (application personnelle de suivi de lectures)";

const OL_FIELDS = [
  "key", "title", "author_name", "cover_i", "number_of_pages_median", "language", "subject",
  "editions", "editions.key", "editions.language", "editions.isbn", "editions.cover_i",
].join(",");

// ---------------------------------------------------------------------------
// Open Library
// ---------------------------------------------------------------------------

type OlEdition = { key?: string; language?: string[]; isbn?: string[]; cover_i?: number };
type OlDoc = {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
  language?: string[];
  subject?: string[];
  editions?: { docs?: OlEdition[] };
};

export function olCover(id: number | undefined): string | null {
  return id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg?default=false` : null;
}

/** Couverture Open Library retrouvée par ISBN (404 s'il n'y en a pas). */
export function openLibraryIsbnCover(isbn: string | null): string | null {
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false` : null;
}

/** Préfère un ISBN français (979-10 / 978-2), sinon le premier ISBN valide. */
function bestIsbn(list: readonly string[] | undefined): string | null {
  const valid = (list ?? []).map(normalizeIsbn).filter((i): i is string => Boolean(i));
  return valid.find((i) => i.startsWith("9782") || i.startsWith("97910")) ?? valid[0] ?? null;
}

export function normalizeOpenLibrary(json: unknown): SearchResult[] {
  const docs = (json as { docs?: OlDoc[] })?.docs ?? [];
  return docs.flatMap((doc): SearchResult[] => {
    if (!doc.title || !doc.key) return [];
    const edition = doc.editions?.docs?.[0];
    const editionFrench = Boolean(edition?.language?.includes("fre"));
    const editionOther = Boolean(edition?.language?.length) && !editionFrench;
    const workFrench = Boolean(doc.language?.includes("fre"));
    return [
      {
        source: "openlibrary",
        sourceId: doc.key,
        title: doc.title.trim(),
        author: doc.author_name?.[0]?.trim() || null,
        pages: doc.number_of_pages_median ?? null,
        // Couverture et ISBN de l'édition si elle est française, sinon ceux de l'œuvre.
        isbn: editionOther ? null : bestIsbn(edition?.isbn),
        coverUrl: olCover(editionFrench ? (edition?.cover_i ?? doc.cover_i) : doc.cover_i),
        genre: guessGenre(doc.subject),
        french: editionFrench ? 2 : workFrench ? 1 : 0,
      },
    ];
  });
}

// ---------------------------------------------------------------------------
// Google Books (facultatif : seulement avec une clé, voir .env.example)
// ---------------------------------------------------------------------------

type GoogleItem = {
  id?: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    pageCount?: number;
    categories?: string[];
    language?: string;
    industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

/** Vignette Google en https uniquement, sans l'effet « page cornée ». */
export function googleCover(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.replace(/^http:\/\//, "https://"));
    if (parsed.protocol !== "https:") return null;
    if (!/(^|\.)(google\.com|googleusercontent\.com|googleapis\.com)$/.test(parsed.hostname)) return null;
    parsed.searchParams.delete("edge");
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeGoogle(json: unknown): SearchResult[] {
  const items = (json as { items?: GoogleItem[] })?.items ?? [];
  return items.flatMap((item): SearchResult[] => {
    const v = item.volumeInfo;
    if (!item.id || !v?.title) return [];
    const ids = v.industryIdentifiers ?? [];
    const isbn =
      normalizeIsbn(ids.find((i) => i.type === "ISBN_13")?.identifier) ??
      normalizeIsbn(ids.find((i) => i.type === "ISBN_10")?.identifier);
    return [
      {
        source: "google",
        sourceId: item.id,
        title: v.title.trim(),
        author: v.authors?.[0]?.trim() || null,
        pages: v.pageCount && v.pageCount > 0 ? v.pageCount : null,
        isbn,
        coverUrl: googleCover(v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail),
        genre: guessGenre(v.categories),
        french: v.language === "fr" ? 2 : 0,
      },
    ];
  });
}

export function googleUrl(query: string, key: string): string {
  const isbn = normalizeIsbn(query);
  const params = new URLSearchParams({
    q: isbn ? `isbn:${isbn}` : query,
    printType: "books",
    maxResults: "20",
    key,
  });
  if (!isbn) params.set("langRestrict", "fr");
  return `https://www.googleapis.com/books/v1/volumes?${params}`;
}

// ---------------------------------------------------------------------------
// Fusion
// ---------------------------------------------------------------------------

export function simplify(text: string | null): string {
  return (text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function lastName(author: string | null): string {
  return simplify(author?.split(/\s+/).at(-1) ?? "");
}

/** 3 = titre identique à la recherche, 2 = commence par, 1 = contient, 0 = autre. */
export function titleMatch(title: string, query: string): number {
  const t = simplify(title);
  const q = simplify(query);
  if (!q) return 0;
  if (t === q) return 3;
  if (t.startsWith(q)) return 2;
  return t.includes(q) ? 1 : 0;
}

/**
 * Classe (titre proche de la recherche, puis éditions françaises, puis avec
 * couverture, puis ordre d'origine) et fusionne les doublons (même titre et
 * auteur, ou même ISBN) en complétant les informations manquantes.
 */
export function rankResults(results: SearchResult[], query = ""): SearchResult[] {
  const ranked = results
    .map((result, index) => ({ result, index, match: titleMatch(result.title, query) }))
    .sort(
      (a, b) =>
        b.match - a.match ||
        b.result.french - a.result.french ||
        Number(Boolean(b.result.coverUrl)) - Number(Boolean(a.result.coverUrl)) ||
        a.index - b.index,
    )
    .map(({ result }) => result);

  const merged: SearchResult[] = [];
  for (const result of ranked) {
    const key = `${simplify(result.title)}|${lastName(result.author)}`;
    const same = merged.find(
      (m) => `${simplify(m.title)}|${lastName(m.author)}` === key || (m.isbn !== null && m.isbn === result.isbn),
    );
    if (!same) {
      merged.push({ ...result });
      continue;
    }
    same.coverUrl ??= result.coverUrl;
    same.isbn ??= result.isbn;
    same.pages ??= result.pages;
    same.genre ??= result.genre;
    same.author ??= result.author;
  }
  return merged.slice(0, MAX_RESULTS);
}

/** Guides scolaires vendus sous le titre de l'œuvre (fiche de lecture, analyse…). */
const STUDY_GUIDE =
  /fiche de lecture|analyse (de l'|de l’|d'une |d’une )?(oe|œ)uvre|(étude|etude|commentaire|résumé|resume|questionnaire) (de |du |d'|d’)|profil d'une|profil d’une|bac (de )?français|lecture analytique|\(analyse\b|\(fiche\b|\(résumé\b|\(resume\b/i;

export function isStudyGuide(title: string): boolean {
  return STUDY_GUIDE.test(title);
}

/** Retire les guides scolaires, sauf si c'est justement ce que l'on cherche. */
export function withoutStudyGuides(results: SearchResult[], query: string): SearchResult[] {
  if (isStudyGuide(query) || /\b(fiche|analyse|résumé|resume|profil)\b/i.test(query)) return results;
  return results.filter((r) => !isStudyGuide(r.title));
}

// ---------------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------------

type Fetch = typeof fetch;

async function getJson(fetchFn: Fetch, url: string): Promise<unknown> {
  const response = await fetchFn(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export function openLibraryUrl(query: string): string {
  const isbn = normalizeIsbn(query);
  const params = new URLSearchParams({ lang: "fre", limit: "30", fields: OL_FIELDS });
  params.set(isbn ? "isbn" : "q", isbn ?? query);
  return `https://openlibrary.org/search.json?${params}`;
}

export type SearchOutcome = { results: SearchResult[]; unavailable: boolean };

/** Un appel, et un second essai en cas d'échec ou de lenteur. */
async function getJsonWithRetry(fetchFn: Fetch, url: string): Promise<unknown> {
  try {
    return await getJson(fetchFn, url);
  } catch {
    return getJson(fetchFn, url);
  }
}

/**
 * Cherche par titre, auteur ou ISBN dans Open Library, et dans Google Books si
 * une clé est fournie (Google complète surtout les couvertures françaises).
 * Chaque source a droit à un second essai. Si Google échoue ou est limité, on
 * garde Open Library sans rien signaler. `unavailable` = aucune source n'a répondu.
 */
export async function searchBooks(
  query: string,
  options: { googleKey?: string; fetchFn?: Fetch } = {},
): Promise<SearchOutcome> {
  const q = query.trim();
  if (!q) return { results: [], unavailable: false };
  const fetchFn = options.fetchFn ?? fetch;

  const [ol, google] = await Promise.allSettled([
    getJsonWithRetry(fetchFn, openLibraryUrl(q)).then(normalizeOpenLibrary),
    options.googleKey
      ? getJsonWithRetry(fetchFn, googleUrl(q, options.googleKey)).then(normalizeGoogle)
      : Promise.resolve([] as SearchResult[]),
  ]);

  const olResults = ol.status === "fulfilled" ? ol.value : [];
  const googleResults = google.status === "fulfilled" ? google.value : [];
  const unavailable = ol.status === "rejected" && (google.status === "rejected" || !options.googleKey);
  return { results: rankResults(withoutStudyGuides([...olResults, ...googleResults], q), q), unavailable };
}
