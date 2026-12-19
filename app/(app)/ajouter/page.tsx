import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { SearchForm, SearchFormView } from "@/components/books/SearchForm";
import { SearchPending } from "@/components/books/SearchPending";
import { PageTitle } from "@/components/layout/PageTitle";
import { prefillQuery } from "@/lib/books/prefill";
import { searchBooks } from "@/lib/books/search";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default function AjouterPage({ searchParams }: PageProps<"/ajouter">) {
  return (
    <>
      <PageTitle>Ajouter un livre</PageTitle>
      <Suspense fallback={<SearchFormView defaultValue="" />}>
        <SearchForm />
      </Suspense>
      <p className={styles.manual}>
        <Link href="/ajouter/manuel">Saisir à la main</Link>
      </p>
      <Suspense fallback={null}>
        <SearchPending>
          <Results searchParams={searchParams} />
        </SearchPending>
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/ajouter">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  if (!q) {
    return <p className={styles.hint}>Cherchez un livre par son titre, son auteur ou son ISBN.</p>;
  }

  const { results, unavailable } = await searchBooks(q, { googleKey: process.env.GOOGLE_BOOKS_API_KEY });

  if (unavailable) {
    return (
      <p className={styles.hint}>
        La recherche est indisponible pour le moment. Vous pouvez{" "}
        <Link href="/ajouter/manuel">saisir le livre à la main</Link>.
      </p>
    );
  }
  if (results.length === 0) {
    return (
      <p className={styles.hint}>
        Aucun livre trouvé pour « {q} ». Vérifiez l’orthographe, ou{" "}
        <Link href={`/ajouter/manuel?${new URLSearchParams({ titre: q })}`}>saisissez-le à la main</Link>.
      </p>
    );
  }

  return (
    <ul className={styles.results} aria-label={`Résultats pour « ${q} »`}>
      {results.map((r) => (
        <li key={`${r.source}:${r.sourceId}`}>
          <Link href={`/ajouter/manuel?${prefillQuery(r)}`} className={styles.result}>
            <span className={styles.cover}>
              <BookCover
                book={{ title: r.title, author: r.author, coverUrl: r.coverUrl }}
                fallback={<GeneratedCover title={r.title} author={r.author} />}
              />
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{r.title}</span>
              {r.author ? <span className={styles.author}>{r.author}</span> : null}
              {r.pages ? <span className={styles.meta}>{r.pages} pages</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
