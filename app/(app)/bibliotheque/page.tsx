import type { Metadata } from "next";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Ma bibliothèque" };

export default function BibliothequePage() {
  return (
    <>
      <PageTitle>Ma bibliothèque</PageTitle>
      <EmptyState>Aucun livre lu pour l’instant.</EmptyState>
    </>
  );
}
