import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { PageTitle } from "@/components/layout/PageTitle";
import { EMPTY_BOOK_FORM } from "@/lib/books/form";
import { getBookWithReadings } from "@/lib/books/queries";
import styles from "../lecture.module.css";

export const metadata: Metadata = { title: "Nouvelle lecture" };

export default function NouvelleLecturePage({ params }: PageProps<"/livre/[id]/lecture">) {
  return (
    <>
      <PageTitle>Nouvelle lecture</PageTitle>
      <Suspense fallback={<p>Chargement…</p>}>
        <ReadingForm params={params} />
      </Suspense>
    </>
  );
}

async function ReadingForm({ params }: { params: PageProps<"/livre/[id]/lecture">["params"] }) {
  const { id } = await params;
  const book = await getBookWithReadings(id);
  if (!book) notFound();

  return (
    <>
      <p className={styles.book}>
        {book.title}
        {book.author ? <span> · {book.author}</span> : null}
      </p>
      <BookForm mode="reading" initial={EMPTY_BOOK_FORM} bookId={book.id} cancelHref={`/livre/${book.id}`} />
    </>
  );
}
