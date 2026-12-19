import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { PageTitle } from "@/components/layout/PageTitle";
import { EMPTY_BOOK_FORM } from "@/lib/books/form";
import { getWish } from "@/lib/books/queries";
import styles from "../../../livre/[id]/lecture.module.css";

export const metadata: Metadata = { title: "Je l’ai lu" };

export default function EnvieLuePage({ params }: PageProps<"/envies/[id]/lu">) {
  return (
    <>
      <PageTitle>Je l’ai lu</PageTitle>
      <Suspense fallback={<p>Chargement…</p>}>
        <ReadForm params={params} />
      </Suspense>
    </>
  );
}

async function ReadForm({ params }: { params: PageProps<"/envies/[id]/lu">["params"] }) {
  const { id } = await params;
  const wish = await getWish(id);
  if (!wish) notFound();

  return (
    <>
      <p className={styles.book}>
        {wish.book.title}
        {wish.book.author ? <span> · {wish.book.author}</span> : null}
      </p>
      <BookForm mode="wishRead" initial={EMPTY_BOOK_FORM} wishId={wish.id} bookId={wish.book.id} cancelHref="/envies" />
    </>
  );
}
