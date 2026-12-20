import Link from "next/link";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import type { BilanReading } from "@/lib/stats/yearStats";
import styles from "./CoverWall.module.css";

/** Toutes les couvertures de l'année, serrées, la plus récente d'abord. */
export function CoverWall({ readings }: { readings: readonly BilanReading[] }) {
  return (
    <ul className={styles.wall}>
      {readings.map((r) => (
        <li key={r.id} className={styles.cell}>
          <Link
            href={`/livre/${r.book.id}`}
            className={styles.link}
            aria-label={r.book.author ? `${r.book.title}, ${r.book.author}` : r.book.title}
          >
            <BookCover
              book={{ title: r.book.title, author: r.book.author, coverUrl: r.book.cover_url, favorite: r.favorite }}
              fallback={
                <GeneratedCover
                  title={r.book.title}
                  author={r.book.author}
                  genre={r.book.genre}
                  motif={r.book.cover_motif}
                  withBookmark={r.favorite}
                />
              }
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
