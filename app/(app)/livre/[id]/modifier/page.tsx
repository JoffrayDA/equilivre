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

  // La lecture la plus récente ; les relectures auront leur propre écran (étape 10).
  const reading = book.readings[0] ?? null;

  return (
    <BookForm
      mode="edit"
      initial={valuesFromRecord(book, reading)}
      bookId={book.id}
      readingId={reading?.id}
      cancelHref={`/livre/${book.id}`}
      drawnCover={<GeneratedCover title={book.title} author={book.author} />}
    />
  );
}
