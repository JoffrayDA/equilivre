import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { DeleteReadingButton } from "@/components/books/DeleteBookButton";
import { PageTitle } from "@/components/layout/PageTitle";
import { valuesFromRecord } from "@/lib/books/form";
import { getBookWithReadings } from "@/lib/books/queries";
import styles from "../../lecture.module.css";

export const metadata: Metadata = { title: "Modifier la lecture" };

export default function ModifierLecturePage({ params }: PageProps<"/livre/[id]/lecture/[lectureId]">) {
  return (
    <>
      <PageTitle>Modifier la lecture</PageTitle>
      <Suspense fallback={<p>Chargement…</p>}>
        <ReadingForm params={params} />
      </Suspense>
    </>
  );
}

async function ReadingForm({ params }: { params: PageProps<"/livre/[id]/lecture/[lectureId]">["params"] }) {
  const { id, lectureId } = await params;
  const book = await getBookWithReadings(id);
  const reading = book?.readings.find((r) => r.id === lectureId);
  if (!book || !reading) notFound();

  return (
    <>
      <p className={styles.book}>
        {book.title}
        {book.author ? <span> · {book.author}</span> : null}
      </p>
      <BookForm
        mode="reading"
        initial={valuesFromRecord(book, reading)}
        bookId={book.id}
        readingId={reading.id}
        cancelHref={`/livre/${book.id}`}
      />
      {/* La seule lecture d'un livre ne se supprime pas : on supprime le livre depuis sa fiche. */}
      {book.readings.length > 1 ? (
        <div className={styles.delete}>
          <DeleteReadingButton bookId={book.id} readingId={reading.id} />
        </div>
      ) : null}
    </>
  );
}
