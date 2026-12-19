import type { Metadata } from "next";
import { BookSearch } from "@/components/books/BookSearch";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default function AjouterPage({ searchParams }: PageProps<"/ajouter">) {
  return (
    <>
      <PageTitle>Ajouter un livre</PageTitle>
      <BookSearch searchParams={searchParams} action="/ajouter" formHref="/ajouter/manuel" />
    </>
  );
}
