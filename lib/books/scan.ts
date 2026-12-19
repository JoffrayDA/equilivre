import { normalizeIsbn } from "./isbn";

/**
 * Parmi les codes-barres lus par la caméra, le premier qui est un ISBN valide
 * (EAN-13 commençant par 978 ou 979). Les autres codes (prix, magasin) sont ignorés.
 */
export function isbnFromBarcodes(values: readonly string[]): string | null {
  for (const value of values) {
    const raw = value.replace(/\D/g, "");
    if (raw.length !== 13) continue;
    const isbn = normalizeIsbn(raw);
    if (isbn) return isbn;
  }
  return null;
}
