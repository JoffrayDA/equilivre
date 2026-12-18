import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";

export default function MesAnneesPage() {
  return (
    <>
      <PageTitle>Mes années</PageTitle>
      <EmptyState>Aucune lecture pour l’instant.</EmptyState>
    </>
  );
}
