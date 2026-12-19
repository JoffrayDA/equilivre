import type { Metadata } from "next";
import { BookSearch } from "@/components/books/BookSearch";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Ajouter à la liste d’achat" };

export default function ChercherEnviePage({ searchParams }: PageProps<"/envies/chercher">) {
  return (
    <>
      <PageTitle>Ajouter à la liste d’achat</PageTitle>
      <BookSearch searchParams={searchParams} action="/envies/chercher" formHref="/envies/ajouter" />
    </>
  );
}
