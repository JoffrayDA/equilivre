import type { Metadata } from "next";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default function AjouterPage() {
  return (
    <>
      <PageTitle>Ajouter un livre</PageTitle>
      <EmptyState>La recherche de livres arrive bientôt.</EmptyState>
    </>
  );
}
