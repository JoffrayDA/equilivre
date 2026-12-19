import Link from "next/link";
import { toRows } from "@/lib/covers/rows";
import { BookCover, type CoverBook } from "./BookCover";
import { GeneratedCover } from "./GeneratedCover";
import styles from "./covers.module.css";

export const BOOKS_PER_SHELF = 3;

export type ShelfBook = CoverBook & {
  id: string;
  /** Si présent, toucher la couverture ouvre cette page. */
  href?: string;
};

/** Livres posés par trois sur des étagères en bois. */
export function Shelf({ books }: { books: readonly ShelfBook[] }) {
  return (
    <div className={styles.shelves}>
      {toRows(books, BOOKS_PER_SHELF).map((row) => (
        <div key={row[0].id} className={styles.shelf}>
          <ul className={styles.row}>
            {row.map((book) => (
              <li key={book.id} className={styles.slot}>
                {book.href ? (
                  <Link
                    href={book.href}
                    className={styles.link}
                    aria-label={book.author ? `${book.title}, ${book.author}` : book.title}
                  >
                    <Cover book={book} />
                  </Link>
                ) : (
                  <Cover book={book} />
                )}
              </li>
            ))}
          </ul>
          <div className={styles.plank} aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

function Cover({ book }: { book: ShelfBook }) {
  return (
    <BookCover
      book={book}
      fallback={
        <GeneratedCover
          title={book.title}
          author={book.author}
          withBookmark={book.favorite}
          genre={book.genre}
          motif={book.motif}
        />
      }
    />
  );
}
