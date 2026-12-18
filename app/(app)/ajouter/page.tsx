import type { Metadata } from "next";
import { BookForm } from "@/components/books/BookForm";
import { PageTitle } from "@/components/layout/PageTitle";
import { EMPTY_BOOK_FORM } from "@/lib/books/form";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default function AjouterPage() {
  return (
    <>
      <PageTitle>Ajouter un livre</PageTitle>
      <BookForm mode="create" initial={EMPTY_BOOK_FORM} cancelHref="/" />
    </>
  );
}
