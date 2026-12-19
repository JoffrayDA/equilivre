import type { Metadata } from "next";
import { Suspense } from "react";
import { BookForm } from "@/components/books/BookForm";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { PageTitle } from "@/components/layout/PageTitle";
import { EMPTY_BOOK_FORM } from "@/lib/books/form";
import { valuesFromQuery } from "@/lib/books/prefill";

export const metadata: Metadata = { title: "Ajouter à la liste d’achat" };

export default function AjouterEnviePage({ searchParams }: PageProps<"/envies/ajouter">) {
  return (
    <>
      <PageTitle>Ajouter à la liste d’achat</PageTitle>
      <Suspense
        fallback={
          <BookForm mode="wish" initial={EMPTY_BOOK_FORM} cancelHref="/envies" drawnCover={<GeneratedCover title="" />} />
        }
      >
        <PrefilledForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PrefilledForm({ searchParams }: { searchParams: PageProps<"/envies/ajouter">["searchParams"] }) {
  const initial = valuesFromQuery(await searchParams);
  return (
    <BookForm
      key={JSON.stringify(initial)}
      mode="wish"
      initial={initial}
      cancelHref="/envies"
      drawnCover={<GeneratedCover title={initial.title} author={initial.author} genre={initial.genre} />}
    />
  );
}
