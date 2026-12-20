import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { CurrentReadPanel } from "@/components/books/CurrentReadPanel";
import { DeleteBookButton } from "@/components/books/DeleteBookButton";
import { LoanPanel } from "@/components/books/LoanPanel";
import { basculerCoupDeCoeur, envieAchetee } from "@/lib/books/actions";
import { finishedLabel } from "@/lib/books/display";
import { formatLabel, genreLabel } from "@/lib/books/labels";
import { getBookWithReadings, getSeriesBooks } from "@/lib/books/queries";
import { tomeLabel } from "@/lib/books/series";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Fiche du livre" };

export default function FicheLivrePage({ params }: PageProps<"/livre/[id]">) {
  return (
    <Suspense fallback={<p className={styles.loading}>Chargement…</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}

async function Fiche({ params }: { params: PageProps<"/livre/[id]">["params"] }) {
  const { id } = await params;
  const book = await getBookWithReadings(id);
  if (!book) notFound();

  const favorite = book.readings.some((r) => r.favorite);
  const seriesBooks = book.series ? await getSeriesBooks(book.series) : [];
  const details = [
    ["Genre", genreLabel(book.genre)],
    ["Pages", book.pages?.toLocaleString("fr-FR")],
  ].filter((d): d is [string, string] => Boolean(d[1]));

  return (
    <article className={styles.fiche}>
      <div className={styles.cover}>
        <BookCover
          book={{ title: book.title, author: book.author, coverUrl: book.cover_url, favorite }}
          fallback={
            <GeneratedCover
              title={book.title}
              author={book.author}
              withBookmark={favorite}
              genre={book.genre}
              motif={book.cover_motif}
            />
          }
        />
      </div>

      <header className={styles.header}>
        <h1 className={styles.title}>{book.title}</h1>
        {book.author ? <p className={styles.author}>{book.author}</p> : null}
        {book.series ? (
          <p className={styles.series}>
            {book.series}
            {book.series_index ? `, ${tomeLabel(book.series_index)}` : ""}
          </p>
        ) : null}
        {book.readings.length > 0 ? (
          <form action={basculerCoupDeCoeur}>
            <input type="hidden" name="bookId" value={book.id} />
            {/* La plus récente : les lectures arrivent triées de la plus récente à la plus ancienne. */}
            <input type="hidden" name="readingId" value={book.readings[0].id} />
            <input type="hidden" name="favorite" value={favorite ? "0" : "1"} />
            <button type="submit" className={styles.favorite} aria-pressed={favorite}>
              <span aria-hidden="true">{favorite ? "♥" : "♡"}</span> Coup de cœur
            </button>
          </form>
        ) : null}
      </header>

      {details.length > 0 ? (
        <dl className={styles.details}>
          {details.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {seriesBooks.length > 1 ? (
        <nav className={styles.seriesList} aria-label={`Série ${book.series}`}>
          <ol>
            {seriesBooks.map((b) => (
              <li key={b.id}>
                {b.id === book.id ? (
                  <span aria-current="page">
                    {b.series_index ? `${b.series_index.toLocaleString("fr-FR")}. ` : ""}
                    {b.title}
                  </span>
                ) : (
                  <Link href={`/livre/${b.id}`}>
                    {b.series_index ? `${b.series_index.toLocaleString("fr-FR")}. ` : ""}
                    {b.title}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      {book.wishes?.kind === "acheter" ? (
        <section className={styles.status} aria-label="Liste d’achat">
          <p className={styles.statusText}>Sur votre liste « À acheter »</p>
          {book.wishes.note ? <p className={styles.statusNote}>{book.wishes.note}</p> : null}
          <form action={envieAchetee}>
            <input type="hidden" name="wishId" value={book.wishes.id} />
            <input type="hidden" name="bookId" value={book.id} />
            <button type="submit" className={styles.statusButton}>
              Acheté
            </button>
          </form>
        </section>
      ) : book.readings.length === 0 && !book.current_reads ? (
        <p className={`${styles.status} ${styles.statusText}`}>Dans votre bibliothèque, pas encore lu</p>
      ) : null}

      <CurrentReadPanel bookId={book.id} pages={book.pages} current={book.current_reads} />

      {book.readings.length > 0 ? (
        <ul className={styles.readings}>
          {book.readings.map((reading) => (
            <li key={reading.id} className={styles.reading}>
              <p className={styles.date}>{finishedLabel(reading)}</p>
              <p className={styles.meta}>
                {reading.rating ? (
                  <span className={styles.rating} aria-label={`Note : ${reading.rating} sur 5`}>
                    {"★".repeat(reading.rating)}
                    <span className={styles.ratingOff}>{"★".repeat(5 - reading.rating)}</span>
                  </span>
                ) : null}
                {formatLabel(reading.format) ? <span>{formatLabel(reading.format)}</span> : null}
              </p>
              {reading.comment ? <p className={styles.comment}>{reading.comment}</p> : null}
              <Link
                href={`/livre/${book.id}/lecture/${reading.id}`}
                className={styles.readingEdit}
                aria-label={`Modifier la lecture : ${finishedLabel(reading)}`}
              >
                Modifier
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <LoanPanel bookId={book.id} lentTo={book.lent_to} lentOn={book.lent_on} />

      <div className={styles.actions}>
        {!book.current_reads ? (
          <Link href={`/livre/${book.id}/lecture`} className={styles.reread}>
            {book.readings.length > 0 ? "J’ai relu ce livre" : "Je l’ai lu"}
          </Link>
        ) : null}
        <Link href={`/livre/${book.id}/modifier`} className={styles.edit}>
          Modifier le livre
        </Link>
        <DeleteBookButton bookId={book.id} title={book.title} />
      </div>
    </article>
  );
}
