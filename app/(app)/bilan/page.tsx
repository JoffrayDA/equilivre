import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Shelf } from "@/components/covers/Shelf";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";
import { GenreChart } from "@/components/stats/GenreChart";
import { MonthChart } from "@/components/stats/MonthChart";
import { bookCountLabel } from "@/lib/books/numberWords";
import { getBilanReadings } from "@/lib/books/queries";
import { bilanYears, yearStats, type YearStats } from "@/lib/stats/yearStats";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Bilan" };

export default function BilanPage({ searchParams }: PageProps<"/bilan">) {
  return (
    <>
      <PageTitle>Bilan</PageTitle>
      <Suspense fallback={<p className={styles.muted}>Calcul du bilan…</p>}>
        <Bilan searchParams={searchParams} />
      </Suspense>
      {/* Provisoire : rejoindra le menu des réglages (étape 15). */}
      <LogoutButton />
    </>
  );
}

async function Bilan({ searchParams }: { searchParams: PageProps<"/bilan">["searchParams"] }) {
  const raw = (await searchParams).annee;
  const readings = await getBilanReadings();
  const years = bilanYears(readings);
  if (years.length === 0) return <EmptyState>Le bilan apparaîtra après vos premières lectures datées.</EmptyState>;

  const asked = Number(Array.isArray(raw) ? raw[0] : raw);
  const year = years.includes(asked) ? asked : years[0];
  const s = yearStats(readings, year);

  return (
    <div className={styles.bilan}>
      <nav aria-label="Choisir l’année" className={styles.years}>
        {years.map((y) => (
          <Link
            key={y}
            href={`/bilan?annee=${y}`}
            replace
            className={styles.yearChip}
            aria-current={y === year ? "page" : undefined}
          >
            {y}
          </Link>
        ))}
      </nav>

      <h2 className={styles.year}>{year}</h2>

      <div className={styles.tiles}>
        <div className={styles.tile}>
          <span className={styles.big}>{s.books}</span>
          <span className={styles.caption}>{s.books > 1 ? "livres lus" : "livre lu"}</span>
          <Trend stats={s} />
        </div>
        <div className={styles.tile}>
          <span className={styles.big}>{s.pages.toLocaleString("fr-FR")}</span>
          <span className={styles.caption}>pages</span>
          {s.pagesUnknown > 0 ? (
            <span className={styles.note}>hors {bookCountLabel(s.pagesUnknown)} sans nombre de pages</span>
          ) : null}
        </div>
      </div>

      <section className={styles.section}>
        <h3 className={styles.heading}>Mois par mois</h3>
        <MonthChart perMonth={s.perMonth} />
        {s.monthUnknown > 0 ? (
          <p className={styles.note}>
            {bookCountLabel(s.monthUnknown)} sans date précise, hors graphique.
          </p>
        ) : null}
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Genres</h3>
        <GenreChart genres={s.genres} />
      </section>

      {s.topAuthor || s.bestRated.length > 0 ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Palmarès</h3>
          {s.topAuthor ? (
            <p className={styles.author}>
              Auteur le plus lu : <strong>{s.topAuthor.name}</strong>, {bookCountLabel(s.topAuthor.count)}
            </p>
          ) : null}
          {s.bestRated.length > 0 ? (
            <ol className={styles.best}>
              {s.bestRated.map((r) => (
                <li key={r.id}>
                  <Link href={`/livre/${r.book.id}`}>{r.book.title}</Link>
                  {r.book.author ? <span className={styles.muted}> · {r.book.author}</span> : null}
                  <span className={styles.stars} aria-label={`${r.rating} sur 5`}>
                    {"★".repeat(r.rating ?? 0)}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ) : null}

      {s.favorites.length > 0 ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Coups de cœur</h3>
          <Shelf
            books={s.favorites.map((r) => ({
              id: r.id,
              href: `/livre/${r.book.id}`,
              title: r.book.title,
              author: r.book.author,
              coverUrl: r.book.cover_url,
              favorite: true,
            }))}
          />
        </section>
      ) : null}
    </div>
  );
}

/** Écart avec l'année précédente, en mots. */
function Trend({ stats }: { stats: YearStats }) {
  if (stats.previousBooks === null) return null;
  const diff = stats.books - stats.previousBooks;
  const text =
    diff === 0
      ? `autant qu’en ${stats.year - 1}`
      : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} par rapport à ${stats.year - 1}`;
  return <span className={styles.note}>{text}</span>;
}
