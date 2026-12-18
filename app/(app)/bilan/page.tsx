import type { Metadata } from "next";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Bilan" };

export default function BilanPage() {
  return (
    <>
      <PageTitle>Bilan</PageTitle>
      <EmptyState>Le bilan apparaîtra après vos premières lectures.</EmptyState>
    </>
  );
}
