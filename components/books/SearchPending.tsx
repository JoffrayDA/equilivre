"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

/** Affiche « Recherche… » à chaque nouvelle recherche, le temps que les résultats arrivent. */
export function SearchPending({ children }: { children: React.ReactNode }) {
  const q = useSearchParams().get("q") ?? "";
  return (
    <Suspense key={q} fallback={<p aria-live="polite">Recherche en cours…</p>}>
      {children}
    </Suspense>
  );
}
