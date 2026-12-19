import Link from "next/link";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { progressPercent } from "@/lib/books/current";
import type { getCurrentReads } from "@/lib/books/queries";
import styles from "./CurrentReads.module.css";

type CurrentRead = Awaited<ReturnType<typeof getCurrentReads>>[number];

/** « En cours » en tête de l'accueil : couverture, titre et avancement de chaque livre. */
export function CurrentReads({ reads }: { reads: readonly CurrentRead[] }) {
  if (reads.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="en-cours">
      <h2 id="en-cours" className={styles.heading}>
        En cours
      </h2>
      <ul className={styles.list}>
        {reads.map(({ id, current_page, book }) => {
          const percent = progressPercent(current_page, book.pages);
          return (
            <li key={id}>
              <Link href={`/livre/${book.id}`} className={styles.item}>
                <span className={styles.cover}>
                  <BookCover
                    book={{ title: book.title, author: book.author, coverUrl: book.cover_url }}
                    fallback={
                      <GeneratedCover
                        title={book.title}
                        author={book.author}
                        genre={book.genre}
                        motif={book.cover_motif}
                      />
                    }
                  />
                </span>
                <span className={styles.body}>
                  <span className={styles.title}>{book.title}</span>
                  {book.author ? <span className={styles.author}>{book.author}</span> : null}
                  {percent !== null ? (
                    <span className={styles.progress}>
                      <span className={styles.bar} aria-hidden="true">
                        <span style={{ width: `${percent}%` }} />
                      </span>
                      <span className={styles.page}>
                        p. {current_page} / {book.pages} · {percent} %
                      </span>
                    </span>
                  ) : current_page !== null ? (
                    <span className={styles.page}>Page {current_page}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
