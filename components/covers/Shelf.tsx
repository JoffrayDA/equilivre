import { toRows } from "@/lib/covers/rows";
import { BookCover, type CoverBook } from "./BookCover";
import { GeneratedCover } from "./GeneratedCover";
import styles from "./covers.module.css";

export const BOOKS_PER_SHELF = 3;

/** Livres posés par trois sur des étagères en bois. */
export function Shelf<T extends CoverBook & { id: string }>({ books }: { books: readonly T[] }) {
  return (
    <div className={styles.shelves}>
      {toRows(books, BOOKS_PER_SHELF).map((row) => (
        <div key={row[0].id} className={styles.shelf}>
          <ul className={styles.row}>
            {row.map((book) => (
              <li key={book.id} className={styles.slot}>
                <BookCover
                  book={book}
                  fallback={
                    <GeneratedCover title={book.title} author={book.author} withBookmark={book.favorite} />
                  }
                />
              </li>
            ))}
          </ul>
          <div className={styles.plank} aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
