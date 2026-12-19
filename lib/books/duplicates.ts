import { lastName, simplify } from "./search";

export type BookIdentity = { title: string; author: string | null; isbn: string | null };

/**
 * Le livre existe-t-il déjà ? Même ISBN, ou même titre (accents, casse et
 * ponctuation ignorés) avec le même nom d'auteur, ou un auteur manquant d'un côté.
 */
export function findDuplicate<T extends BookIdentity>(candidate: BookIdentity, books: readonly T[]): T | null {
  const title = simplify(candidate.title);
  const author = lastName(candidate.author);
  return (
    books.find((book) => {
      if (candidate.isbn && book.isbn === candidate.isbn) return true;
      if (simplify(book.title) !== title) return false;
      const other = lastName(book.author);
      return !author || !other || author === other;
    }) ?? null
  );
}
