import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CurrentReads } from "@/components/books/CurrentReads";
import { LibraryFilters } from "@/components/books/LibraryFilters";
import { Shelf } from "@/components/covers/Shelf";
import { PageTitle } from "@/components/layout/PageTitle";
import {
  bookState,
  filterLibrary,
  groupLibrary,
  hasFilters,
  inLibrary,
  isFavorite,
  LIBRARY_STATUSES,
  libraryHref,
  parseLibraryParams,
  statusCounts,
} from "@/lib/books/library";
import { bookCountLabel, numberToFrenchWords } from "@/lib/books/numberWords";
import { getCurrentReads, getLibraryBooks } from "@/lib/books/queries";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Ma bibliothèque" };

export default function BibliothequePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <PageTitle>Ma bibliothèque</PageTitle>
      <Suspense fallback={<p className={styles.muted}>Chargement de vos étagères…</p>}>
        <Library searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Library({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const query = await searchParams;
  const params = parseLibraryParams(query);
  const [all, current] = await Promise.all([getLibraryBooks(), getCurrentReads()]);
  const books = all.filter(inLibrary);

  if (books.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>Vos étagères attendent leur premier livre.</p>
        <p className={styles.emptyText}>Ajoutez un livre lu, en cours ou qui attend sur votre table de nuit.</p>
        <Link href="/ajouter" className={styles.emptyButton}>
          Ajouter mon premier livre
        </Link>
      </div>
    );
  }

  const counts = statusCounts(books);
  // Rien de lu encore : on ouvre directement sur « À lire ».
  if (!query.statut && counts.lus === 0) params.statut = "a_lire";
  const shown = filterLibrary(books, params);
  const filtered = hasFilters(params);
  const total = counts[params.statut];

  // « À lire » : les livres en cours en tête, avec leur avancement.
  const reading = params.statut === "a_lire" ? shown.filter((b) => bookState(b) === "en_cours") : [];
  const readingIds = new Set(reading.map((b) => b.id));
  const groups = groupLibrary(
    shown.filter((b) => !readingIds.has(b.id)),
    params.tri,
  );
  if (reading.length > 0 && groups.length === 1 && groups[0].label === null) groups[0].label = "Pas encore lus";

  return (
    <>
      <div className={styles.bar}>
        <nav className={styles.tabs} aria-label="Quels livres">
          {LIBRARY_STATUSES.map((s) => (
            <Link
              key={s.value}
              href={libraryHref(params, { statut: s.value })}
              className={styles.tab}
              aria-current={params.statut === s.value ? "page" : undefined}
              replace
            >
              {s.label} <span className={styles.tabCount}>{counts[s.value]}</span>
            </Link>
          ))}
        </nav>

        {/* La clé remet les champs à jour quand l'URL change (retour arrière, « Tout afficher »). */}
        <LibraryFilters key={JSON.stringify(params)} params={params} />
      </div>

      {filtered ? (
        <p className={styles.count} aria-live="polite">
          {`${bookCountLabel(shown.length)} sur ${numberToFrenchWords(total)}`}
          {" · "}
          <Link
            href={libraryHref(params, { q: "", genre: "", format: "", coeur: false, pretes: false })}
            className={styles.reset}
          >
            Tout afficher
          </Link>
        </p>
      ) : null}

      {shown.length === 0 ? <p className={styles.muted}>Aucun livre ne correspond à ces critères.</p> : null}

      <div className={styles.groups}>
        {reading.length > 0 ? <CurrentReads reads={current.filter((r) => readingIds.has(r.book.id))} /> : null}
        {groups.map((group) => {
          // Rangement par année : les livres en cours gardent leur barre d'avancement.
          if (group.key === "en-cours") {
            const ids = new Set(group.books.map((b) => b.id));
            return <CurrentReads key={group.key} reads={current.filter((r) => ids.has(r.book.id))} />;
          }
          const headingId = `etagere-${group.key}`;
          return (
            <section key={group.key} aria-labelledby={group.label ? headingId : undefined}>
              {group.label ? (
                <h2 id={headingId} className={styles.heading}>
                  <span className={group.large ? styles.year : styles.groupName}>{group.label}</span>{" "}
                  <span className={styles.groupCount}>
                    <span className="theme-words">{bookCountLabel(group.books.length)}</span>
                    <span className="theme-digits">
                      {group.books.length} {group.books.length > 1 ? "livres" : "livre"}
                    </span>
                  </span>
                </h2>
              ) : null}
              <Shelf
                books={group.books.map((b) => ({
                  id: b.id,
                  href: `/livre/${b.id}`,
                  title: b.title,
                  author: b.author,
                  coverUrl: b.cover_url,
                  genre: b.genre,
                  motif: b.cover_motif,
                  favorite: isFavorite(b),
                }))}
              />
            </section>
          );
        })}
      </div>
    </>
  );
}
