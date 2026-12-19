import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { PageTitle } from "@/components/layout/PageTitle";
import { valuesFromRecord } from "@/lib/books/form";
import { getBookWithReadings } from "@/lib/books/queries";

export const metadata: Metadata = { title: "Modifier le livre" };

export default function ModifierLivrePage({ params }: PageProps<"/livre/[id]/modifier">) {
  return (
    <>
      <PageTitle>Modifier le livre</PageTitle>
      <Suspense fallback={<p>Chargement…</p>}>
        <EditForm params={params} />
      </Suspense>
    </>
  );
}

async function EditForm({ params }: { params: PageProps<"/livre/[id]/modifier">["params"] }) {
  const { id } = await params;
  const book = await getBookWithReadings(id);
  if (!book) notFound();

  // Le livre seul ; chaque lecture a son propre écran.
  return (
    <BookForm
      mode="book"
      initial={valuesFromRecord(book, null)}
      bookId={book.id}
      cancelHref={`/livre/${book.id}`}
      drawnCover={
        <GeneratedCover title={book.title} author={book.author} genre={book.genre} motif={book.cover_motif} />
      }
    />
  );
}
