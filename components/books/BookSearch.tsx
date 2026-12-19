import Link from "next/link";
import { Suspense } from "react";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { prefillQuery } from "@/lib/books/prefill";
import { searchBooks } from "@/lib/books/search";
import { SearchForm, SearchFormView } from "./SearchForm";
import { SearchPending } from "./SearchPending";
import styles from "./BookSearch.module.css";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Props = {
  searchParams: SearchParams;
  /** Page de la recherche elle-même (action du formulaire). */
  action: string;
  /** Formulaire ouvert par « Saisir à la main » ou par un résultat (prérempli). */
  formHref: string;
};

/** Recherche par titre, auteur ou ISBN, avec le lien « Saisir à la main » toujours visible. */
export function BookSearch({ searchParams, action, formHref }: Props) {
  return (
    <>
      <Suspense fallback={<SearchFormView action={action} defaultValue="" />}>
        <SearchForm action={action} />
      </Suspense>
      <p className={styles.manual}>
        <Link href={formHref}>Saisir à la main</Link>
      </p>
      <Suspense fallback={null}>
        <SearchPending>
          <Results searchParams={searchParams} formHref={formHref} />
        </SearchPending>
      </Suspense>
    </>
  );
}

async function Results({ searchParams, formHref }: { searchParams: SearchParams; formHref: string }) {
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
        <Link href={formHref}>saisir le livre à la main</Link>.
      </p>
    );
  }
  if (results.length === 0) {
    return (
      <p className={styles.hint}>
        Aucun livre trouvé pour « {q} ». Vérifiez l’orthographe, ou{" "}
        <Link href={`${formHref}?${new URLSearchParams({ titre: q })}`}>saisissez-le à la main</Link>.
      </p>
    );
  }

  return (
    <ul className={styles.results} aria-label={`Résultats pour « ${q} »`}>
      {results.map((r) => (
        <li key={`${r.source}:${r.sourceId}`}>
          <Link href={`${formHref}?${prefillQuery(r)}`} className={styles.result}>
            <span className={styles.cover}>
              <BookCover
                book={{ title: r.title, author: r.author, coverUrl: r.coverUrl }}
                fallback={<GeneratedCover title={r.title} author={r.author} genre={r.genre} />}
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
