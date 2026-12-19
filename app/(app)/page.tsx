import Link from "next/link";
import { Suspense } from "react";
import { CurrentReads } from "@/components/books/CurrentReads";
import { Shelf } from "@/components/covers/Shelf";
import { PageTitle } from "@/components/layout/PageTitle";
import { groupByYear } from "@/lib/books/byYear";
import { bookCountLabel } from "@/lib/books/numberWords";
import { getCurrentReads, getReadingsWithBooks } from "@/lib/books/queries";
import styles from "./page.module.css";

export default function MesAnneesPage() {
  return (
    <>
      <PageTitle>Mes années</PageTitle>
      <Suspense fallback={<p className={styles.loading}>Chargement de vos étagères…</p>}>
        <Years />
      </Suspense>
    </>
  );
}

async function Years() {
  const [readings, current] = await Promise.all([getReadingsWithBooks(), getCurrentReads()]);

  if (readings.length === 0 && current.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>Vos étagères attendent leur premier livre.</p>
        <p className={styles.emptyText}>Ajoutez une lecture : elle viendra se poser ici, rangée avec son année.</p>
        <Link href="/ajouter" className={styles.emptyButton}>
          Ajouter mon premier livre
        </Link>
      </div>
    );
  }

  return (
    <>
      <CurrentReads reads={current} />
      <div className={styles.years}>
        {groupByYear(readings).map(({ year, items }) => (
          <section key={year ?? "inconnue"} aria-labelledby={`annee-${year ?? "inconnue"}`}>
            <h2 id={`annee-${year ?? "inconnue"}`} className={styles.heading}>
              <span className={styles.year}>{year ?? "Date inconnue"}</span>{" "}
              <span className={styles.count}>
                <span className="theme-words">{bookCountLabel(items.length)}</span>
                <span className="theme-digits">
                  {items.length} {items.length > 1 ? "livres" : "livre"}
                </span>
              </span>
            </h2>
            <Shelf
              books={items.map((r) => ({
                id: r.id,
                href: `/livre/${r.book.id}`,
                title: r.book.title,
                author: r.book.author,
                coverUrl: r.book.cover_url,
                favorite: r.favorite,
                genre: r.book.genre,
                motif: r.book.cover_motif,
              }))}
            />
          </section>
        ))}
      </div>
    </>
  );
}
