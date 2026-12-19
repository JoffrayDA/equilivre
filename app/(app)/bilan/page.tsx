import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Shelf } from "@/components/covers/Shelf";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";
import { GenreChart } from "@/components/stats/GenreChart";
import { GoalTile } from "@/components/stats/GoalTile";
import { MonthChart } from "@/components/stats/MonthChart";
import { bookCountLabel } from "@/lib/books/numberWords";
import { bookState, inLibrary } from "@/lib/books/library";
import { getBilanReadings, getGoal, getLibraryBooks } from "@/lib/books/queries";
import { bilanYears, yearStats, type YearStats } from "@/lib/stats/yearStats";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Statistiques" };

export default function BilanPage({ searchParams }: PageProps<"/bilan">) {
  return (
    <>
      <PageTitle>Statistiques</PageTitle>
      <Suspense fallback={<p className={styles.muted}>Calcul…</p>}>
        <LibrarySummary />
      </Suspense>
      <Suspense fallback={null}>
        <Bilan searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Bilan({ searchParams }: { searchParams: PageProps<"/bilan">["searchParams"] }) {
  const raw = (await searchParams).annee;
  const readings = await getBilanReadings();
  const today = new Date();
  const currentYear = today.getFullYear();
  // L'année en cours est toujours proposée, pour pouvoir y fixer un objectif.
  const years = [...new Set([currentYear, ...bilanYears(readings)])].sort((a, b) => b - a);

  const asked = Number(Array.isArray(raw) ? raw[0] : raw);
  const year = years.includes(asked) ? asked : currentYear;
  const s = yearStats(readings, year);
  const target = await getGoal(year);
  const showGoal = year >= currentYear || target !== null;

  if (s.books === 0) {
    return (
      <div className={styles.bilan}>
        <YearNav years={years} year={year} />
        <h2 className={styles.year}>{year}</h2>
        {showGoal ? <GoalTile year={year} done={0} target={target} today={today} /> : null}
        <EmptyState>Le bilan apparaîtra après vos premières lectures datées de {year}.</EmptyState>
      </div>
    );
  }

  return (
    <div className={styles.bilan}>
      <YearNav years={years} year={year} />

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

      {showGoal ? <GoalTile year={year} done={s.books} target={target} today={today} /> : null}

      <section className={styles.section}>
        <h3 className={styles.heading}>Mois par mois</h3>
        <MonthChart perMonth={s.perMonth} />
        {s.monthUnknown > 0 ? (
          <p className={styles.note}>{bookCountLabel(s.monthUnknown)} sans date précise, hors graphique.</p>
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
              genre: r.book.genre,
              motif: r.book.cover_motif,
              favorite: true,
            }))}
          />
        </section>
      ) : null}
    </div>
  );
}

function YearNav({ years, year }: { years: number[]; year: number }) {
  return (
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

/** Toute la bibliothèque, toutes années confondues : chaque nombre mène à la liste correspondante. */
async function LibrarySummary() {
  const books = await getLibraryBooks();
  const mine = books.filter(inLibrary);
  const count = (state: string) => mine.filter((b) => bookState(b) === state).length;
  const counts = { lus: mine.filter((b) => b.readings.length > 0).length, pile: count("pile"), en_cours: count("en_cours") };
  const toBuy = books.filter((b) => b.wishes?.kind === "acheter").length;
  const tiles = [
    { n: counts.lus, one: "livre lu", many: "livres lus", href: "/" },
    { n: counts.pile, one: "pas encore lu", many: "pas encore lus", href: "/?statut=a_lire" },
    { n: counts.en_cours, one: "en cours", many: "en cours", href: "/?statut=a_lire" },
    { n: toBuy, one: "à acheter", many: "à acheter", href: "/envies" },
  ];
  return (
    <section className={styles.summary} aria-label="Ma bibliothèque">
      {tiles.map((t) => (
        <Link key={t.one} href={t.href} className={styles.summaryTile}>
          <span className={styles.summaryNumber}>{t.n}</span>
          <span className={styles.caption}>{t.n > 1 ? t.many : t.one}</span>
        </Link>
      ))}
    </section>
  );
}
