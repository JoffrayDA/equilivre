import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LibraryFilters } from "@/components/books/LibraryFilters";
import { Shelf } from "@/components/covers/Shelf";
import { PageTitle } from "@/components/layout/PageTitle";
import { filterLibrary, hasFilters, parseLibraryParams } from "@/lib/books/library";
import { bookCountLabel, numberToFrenchWords } from "@/lib/books/numberWords";
import { getLibraryBooks } from "@/lib/books/queries";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Ma bibliothèque" };

export default function BibliothequePage({ searchParams }: PageProps<"/bibliotheque">) {
  return (
    <>
      <PageTitle>Ma bibliothèque</PageTitle>
      <Suspense fallback={<p className={styles.muted}>Chargement de la bibliothèque…</p>}>
        <Library searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Library({ searchParams }: { searchParams: PageProps<"/bibliotheque">["searchParams"] }) {
  const params = parseLibraryParams(await searchParams);
  const books = await getLibraryBooks();

  if (books.length === 0) {
    return (
      <div className={styles.empty}>
        <p>Votre bibliothèque est encore vide.</p>
        <Link href="/ajouter" className={styles.button}>
          Ajouter un livre
        </Link>
      </div>
    );
  }

  const shown = filterLibrary(books, params);
  const filtered = hasFilters(params);

  return (
    <>
      {/* La clé remet les champs à jour quand l'URL change (retour arrière, « Tout afficher »). */}
      <LibraryFilters key={JSON.stringify(params)} params={params} />
      <p className={styles.count} aria-live="polite">
        {filtered ? `${bookCountLabel(shown.length)} sur ${numberToFrenchWords(books.length)}` : bookCountLabel(shown.length)}
        {filtered ? (
          <>
            {" · "}
            <Link href="/bibliotheque" className={styles.reset}>
              Tout afficher
            </Link>
          </>
        ) : null}
      </p>
      {shown.length > 0 ? (
        <Shelf
          books={shown.map((b) => ({
            id: b.id,
            href: `/livre/${b.id}`,
            title: b.title,
            author: b.author,
            coverUrl: b.cover_url,
            genre: b.genre,
            motif: b.cover_motif,
            favorite: b.readings.some((r) => r.favorite),
          }))}
        />
      ) : (
        <p className={styles.muted}>Aucun livre ne correspond à ces critères.</p>
      )}
    </>
  );
}
