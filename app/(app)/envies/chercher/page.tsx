import type { Metadata } from "next";
import { BookSearch } from "@/components/books/BookSearch";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Ajouter une envie" };

export default function ChercherEnviePage({ searchParams }: PageProps<"/envies/chercher">) {
  return (
    <>
      <PageTitle>Ajouter une envie</PageTitle>
      <BookSearch searchParams={searchParams} action="/envies/chercher" formHref="/envies/ajouter" />
    </>
  );
}
