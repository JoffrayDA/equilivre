import type { Metadata } from "next";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { PageTitle } from "@/components/layout/PageTitle";
import { EMPTY_BOOK_FORM } from "@/lib/books/form";
import { valuesFromQuery } from "@/lib/books/prefill";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default function AjouterManuelPage({ searchParams }: PageProps<"/ajouter/manuel">) {
  return (
    <>
      <PageTitle>Ajouter un livre</PageTitle>
      <Suspense
        fallback={
          <BookForm mode="create" initial={EMPTY_BOOK_FORM} cancelHref="/ajouter" drawnCover={<GeneratedCover title="" />} />
        }
      >
        <PrefilledForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PrefilledForm({ searchParams }: { searchParams: PageProps<"/ajouter/manuel">["searchParams"] }) {
  const initial = valuesFromQuery(await searchParams);
  return (
    <BookForm
      key={JSON.stringify(initial)}
      mode="create"
      initial={initial}
      cancelHref="/ajouter"
      drawnCover={<GeneratedCover title={initial.title} author={initial.author} genre={initial.genre} />}
    />
  );
}
