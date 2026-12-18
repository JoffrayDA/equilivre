import type { Metadata } from "next";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Mes envies" };

export default function EnviesPage() {
  return (
    <>
      <PageTitle>Mes envies</PageTitle>
      <EmptyState>Aucune envie pour l’instant.</EmptyState>
    </>
  );
}
