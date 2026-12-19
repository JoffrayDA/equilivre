import type { BookFormat, Genre } from "@/lib/supabase/database.types";
import { parseCsv, toCsv } from "./csv";
import { normalizeIsbn } from "./isbn";
import { FORMATS, GENRES } from "./labels";

/** pile = je l'ai, pas encore lu ; envie_acheter = je ne l'ai pas (liste d'achat). */
export type TransferStatus = "lu" | "en_cours" | "pile" | "envie_acheter";

/** Une ligne d'export ou d'import : un livre et une lecture, une lecture en cours ou une envie. */
export type TransferRow = {
  title: string;
  author: string | null;
  isbn: string | null;
  genre: Genre | null;
  pages: number | null;
  series: string | null;
  seriesIndex: number | null;
  status: TransferStatus;
  finishedOn: string | null;
  finishedYear: number | null;
  format: BookFormat | null;
  rating: number | null;
  favorite: boolean;
  comment: string | null;
  lentTo: string | null;
};

/** En-tête de l'export Équilivre (relu tel quel à l'import). */
export const EXPORT_HEADER = [
  "Titre",
  "Auteur",
  "ISBN",
  "Genre",
  "Pages",
  "Série",
  "Tome",
  "Statut",
  "Date de fin",
  "Année",
  "Format",
  "Note",
  "Coup de cœur",
  "Commentaire",
  "Prêté à",
] as const;

const STATUS_LABELS: Record<TransferStatus, string> = {
  lu: "lu",
  en_cours: "en cours",
  pile: "pas encore lu",
  envie_acheter: "à acheter",
};

/** Libellés des anciens exports, relus à l'import. « envie à lire » : livre pas encore acheté. */
const LEGACY_STATUS_LABELS: Record<string, TransferStatus> = {
  "envie à lire": "envie_acheter",
  "envie à acheter": "envie_acheter",
};

export function exportCsv(rows: readonly TransferRow[]): string {
  return toCsv(
    EXPORT_HEADER,
    rows.map((r) => [
      r.title,
      r.author,
      r.isbn,
      GENRES.find((g) => g.value === r.genre)?.label ?? null,
      r.pages,
      r.series,
      r.seriesIndex,
      STATUS_LABELS[r.status],
      r.finishedOn,
      r.finishedYear,
      FORMATS.find((f) => f.value === r.format)?.label ?? null,
      r.rating,
      r.favorite,
      r.comment,
      r.lentTo,
    ]),
  );
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

const MAX_ROWS = 5000;

const text = (v: string | undefined, max: number) => {
  const t = (v ?? "").trim();
  return t ? t.slice(0, max) : null;
};

const int = (v: string | undefined, min: number, max: number) => {
  const n = Number((v ?? "").trim());
  return (v ?? "").trim() && Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** « 2024/03/15 », « 2024-03-15 » ou « 15/03/2024 » → « 2024-03-15 ». */
export function isoDate(raw: string | undefined): string | null {
  const t = (raw ?? "").trim();
  let m = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  let y: number, mo: number, d: number;
  if (m) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else return null;
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  if (y < 1900 || y > 2200) return null;
  return date.toISOString().slice(0, 10);
}

/** Goodreads écrit les ISBN sous la forme ="9782070409228". */
const isbnCell = (v: string | undefined) => normalizeIsbn((v ?? "").replace(/[="]/g, ""));

function fromEquilivre(get: (name: string) => string | undefined): TransferRow | null {
  const title = text(get("Titre"), 500);
  if (!title) return null;
  const statusText = (get("Statut") ?? "").trim().toLowerCase();
  const status = ((Object.entries(STATUS_LABELS).find(([, label]) => label === statusText)?.[0] as
    TransferStatus | undefined) ??
    LEGACY_STATUS_LABELS[statusText] ??
    "lu") as TransferStatus;
  const finishedOn = isoDate(get("Date de fin"));
  const series = text(get("Série"), 300);
  const tome = Number((get("Tome") ?? "").replace(",", "."));
  const genreText = (get("Genre") ?? "").trim().toLowerCase();
  const formatText = (get("Format") ?? "").trim().toLowerCase();
  return {
    title,
    author: text(get("Auteur"), 300),
    isbn: isbnCell(get("ISBN")),
    genre: GENRES.find((g) => g.label.toLowerCase() === genreText || g.value === genreText)?.value ?? null,
    pages: int(get("Pages"), 1, 99999),
    series,
    seriesIndex: series && tome > 0 && tome < 10000 ? Math.round(tome * 10) / 10 : null,
    status,
    finishedOn: status === "lu" ? finishedOn : null,
    finishedYear:
      status === "lu" ? (finishedOn ? Number(finishedOn.slice(0, 4)) : int(get("Année"), 1900, 2200)) : null,
    format: FORMATS.find((f) => f.label.toLowerCase() === formatText || f.value === formatText)?.value ?? null,
    rating: int(get("Note"), 1, 5),
    favorite: /^(oui|yes|1|true|x)$/i.test((get("Coup de cœur") ?? "").trim()),
    comment: text(get("Commentaire"), 5000),
    lentTo: text(get("Prêté à"), 200),
  };
}

function fromGoodreads(get: (name: string) => string | undefined): TransferRow | null {
  const title = text(get("Title"), 500);
  if (!title) return null;
  const shelf = (get("Exclusive Shelf") ?? "").trim();
  const status: TransferStatus =
    shelf === "currently-reading" ? "en_cours" : shelf === "to-read" ? "envie_acheter" : "lu";
  const finishedOn = status === "lu" ? isoDate(get("Date Read")) : null;
  const shelves = (get("Bookshelves") ?? "").toLowerCase();
  return {
    title,
    author: text(get("Author"), 300),
    isbn: isbnCell(get("ISBN13")) ?? isbnCell(get("ISBN")),
    genre: null,
    pages: int(get("Number of Pages"), 1, 99999),
    series: null,
    seriesIndex: null,
    status,
    finishedOn,
    finishedYear: finishedOn ? Number(finishedOn.slice(0, 4)) : null,
    format: /kindle|ebook|e-book|liseuse/.test((get("Binding") ?? "").toLowerCase())
      ? "liseuse"
      : /audio/.test((get("Binding") ?? "").toLowerCase())
        ? "audio"
        : null,
    rating: int(get("My Rating"), 1, 5),
    favorite: /favou?rites?|coups? de c(oe|œ)ur/.test(shelves),
    comment: text(get("My Review")?.replace(/<br\s*\/?>/gi, "\n"), 5000),
    lentTo: null,
  };
}

export type ImportParse =
  { ok: true; source: "equilivre" | "goodreads"; rows: TransferRow[]; skipped: number } | { ok: false; error: string };

/** Reconnaît un export Équilivre ou Goodreads et le convertit en lignes à importer. */
export function parseImport(csv: string): ImportParse {
  const [header, ...lines] = parseCsv(csv);
  if (!header) return { ok: false, error: "Le fichier est vide." };
  const names = header.map((h) => h.trim());
  const source = names.includes("Titre")
    ? "equilivre"
    : names.includes("Title") && names.includes("Exclusive Shelf")
      ? "goodreads"
      : null;
  if (!source) {
    return { ok: false, error: "Format non reconnu : utilisez un export Équilivre ou Goodreads (fichier CSV)." };
  }
  if (lines.length > MAX_ROWS) return { ok: false, error: `Trop de lignes (${MAX_ROWS} au plus).` };

  const convert = source === "equilivre" ? fromEquilivre : fromGoodreads;
  const rows: TransferRow[] = [];
  let skipped = 0;
  for (const line of lines) {
    const get = (name: string) => line[names.indexOf(name)];
    const row = convert(get);
    if (row) rows.push(row);
    else skipped++;
  }
  return { ok: true, source, rows, skipped };
}
