import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/layout/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";
import { BarList } from "@/components/stats/BarList";
import { CoverWall } from "@/components/stats/CoverWall";
import { GoalTile } from "@/components/stats/GoalTile";
import { MonthToggle } from "@/components/stats/MonthToggle";
import { bookCountLabel } from "@/lib/books/numberWords";
import { bookState, inLibrary } from "@/lib/books/library";
import { getBilanReadings, getGoal, getLibraryBooks } from "@/lib/books/queries";
import { bilanYears, yearStats, type BilanReading, type YearStats } from "@/lib/stats/yearStats";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Statistiques" };

export default function BilanPage({ searchParams }: PageProps<"/bilan">) {
  return (
    <>
      <PageTitle>Statistiques</PageTitle>
      <Suspense fallback={<p className={styles.muted}>Calcul…</p>}>
        <Bilan searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <LibrarySummary />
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
        {showGoal ? <GoalTile year={year} done={0} target={target} today={today} /> : null}
        <EmptyState>Les statistiques apparaîtront après vos premières lectures datées de {year}.</EmptyState>
      </div>
    );
  }

  return (
    <div className={styles.bilan}>
      <YearNav years={years} year={year} />

      {showGoal ? <GoalTile year={year} done={s.books} target={target} today={today} /> : null}

      <div className={styles.tiles}>
        <div className={styles.tile}>
          <span className={styles.big}>{s.books}</span>
          <span className={styles.caption}>{s.books > 1 ? "livres lus" : "livre lu"}</span>
          <Trend stats={s} />
        </div>
        <div className={styles.tile}>
          <span className={styles.big}>{s.pages.toLocaleString("fr-FR")}</span>
          <span className={styles.caption}>pages</span>
          {s.pagesUnknown > 0 ? <span className={styles.note}>hors {s.pagesUnknown} sans nombre de pages</span> : null}
        </div>
        {s.averageRating !== null ? (
          <div className={styles.tile}>
            <span className={styles.big}>
              {s.averageRating.toLocaleString("fr-FR")}
              <span className={styles.unit}> ★</span>
            </span>
            <span className={styles.caption}>note moyenne</span>
          </div>
        ) : null}
        {s.averagePages !== null ? (
          <div className={styles.tile}>
            <span className={styles.big}>{s.averagePages.toLocaleString("fr-FR")}</span>
            <span className={styles.caption}>pages par livre</span>
          </div>
        ) : null}
      </div>

      <section className={styles.section}>
        <h3 className={styles.heading}>Mois par mois</h3>
        <MonthToggle books={s.perMonth} pages={s.pagesPerMonth} />
        {s.monthUnknown > 0 ? (
          <p className={styles.note}>{bookCountLabel(s.monthUnknown)} sans date précise, hors graphique.</p>
        ) : null}
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Genres</h3>
        <BarList items={s.genres} />
      </section>

      {s.formats.length > 1 || s.formats[0]?.label !== "Format non précisé" ? (
        <section className={styles.section}>
          <h3 className={styles.heading}>Formats</h3>
          <BarList items={s.formats} />
        </section>
      ) : null}

      <Records stats={s} />

      <section className={styles.section}>
        <h3 className={styles.heading}>Mes livres de {year}</h3>
        <CoverWall readings={s.all} />
      </section>
    </div>
  );
}

/** ‹ 2026 › : passe à l'année précédente ou suivante qui a des lectures. */
function YearNav({ years, year }: { years: number[]; year: number }) {
  const i = years.indexOf(year);
  const newer = years[i - 1];
  const older = years[i + 1];
  return (
    <nav aria-label="Choisir l’année" className={styles.years}>
      {older ? (
        <Link href={`/bilan?annee=${older}`} replace className={styles.arrow} aria-label={`Année ${older}`}>
          ‹
        </Link>
      ) : (
        <span className={styles.arrow} aria-hidden="true" />
      )}
      <h2 className={styles.year}>{year}</h2>
      {newer ? (
        <Link href={`/bilan?annee=${newer}`} replace className={styles.arrow} aria-label={`Année ${newer}`}>
          ›
        </Link>
      ) : (
        <span className={styles.arrow} aria-hidden="true" />
      )}
    </nav>
  );
}

/** Écart avec l'année précédente. */
function Trend({ stats }: { stats: YearStats }) {
  if (stats.previousBooks === null) return null;
  const diff = stats.books - stats.previousBooks;
  const text =
    diff === 0
      ? `autant qu’en ${stats.year - 1}`
      : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} par rapport à ${stats.year - 1}`;
  return <span className={styles.note}>{text}</span>;
}

/** Plus long, plus court, auteur le plus lu, mieux notés. */
function Records({ stats: s }: { stats: YearStats }) {
  const rows: { label: string; reading?: BilanReading; text?: string; detail: string }[] = [];
  if (s.longest) rows.push({ label: "Le plus long", reading: s.longest, detail: `${s.longest.book.pages} p.` });
  if (s.shortest) rows.push({ label: "Le plus court", reading: s.shortest, detail: `${s.shortest.book.pages} p.` });
  if (s.topAuthor) rows.push({ label: "Auteur le plus lu", text: s.topAuthor.name, detail: `${s.topAuthor.count} livres` });
  if (rows.length === 0 && s.bestRated.length === 0) return null;

  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>Records</h3>
      {rows.length > 0 ? (
        <dl className={styles.records}>
          {rows.map((row) => (
            <div key={row.label} className={styles.record}>
              <dt>{row.label}</dt>
              <dd>
                {row.reading ? <Link href={`/livre/${row.reading.book.id}`}>{row.reading.book.title}</Link> : row.text}
                <span className={styles.muted}> · {row.detail}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {s.bestRated.length > 0 ? (
        <>
          <p className={styles.subheading}>Mieux notés</p>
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
        </>
      ) : null}
    </section>
  );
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
    <section className={styles.librarySection} aria-labelledby="toute-la-bibliotheque">
      <h3 id="toute-la-bibliotheque" className={styles.heading}>
        Toute la bibliothèque
      </h3>
      <div className={styles.summary}>
        {tiles.map((t) => (
          <Link key={t.one} href={t.href} className={styles.summaryTile}>
            <span className={styles.summaryNumber}>{t.n}</span>
            <span className={styles.caption}>{t.n > 1 ? t.many : t.one}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
