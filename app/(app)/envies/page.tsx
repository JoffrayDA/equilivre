import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteWishButton } from "@/components/books/DeleteBookButton";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { PageTitle } from "@/components/layout/PageTitle";
import { commencerLecture, envieAchetee } from "@/lib/books/actions";
import { getWishes } from "@/lib/books/queries";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Mes envies" };

const SECTIONS = [
  { kind: "acheter", title: "À acheter" },
  { kind: "pile", title: "Pas encore lus" },
] as const;

export default function EnviesPage() {
  return (
    <>
      <PageTitle>Mes envies</PageTitle>
      <Link href="/envies/chercher" className={styles.add}>
        Ajouter une envie
      </Link>
      <Suspense fallback={<p className={styles.muted}>Chargement…</p>}>
        <Wishes />
      </Suspense>
    </>
  );
}

async function Wishes() {
  const wishes = await getWishes();
  if (wishes.length === 0) {
    return <p className={styles.muted}>Aucune envie pour l’instant. Notez ici les livres qui vous font de l’œil.</p>;
  }

  return SECTIONS.map(({ kind, title }) => {
    const items = wishes.filter((w) => w.kind === kind);
    if (items.length === 0) return null;
    return (
      <section key={kind} className={styles.section} aria-labelledby={`envies-${kind}`}>
        <h2 id={`envies-${kind}`} className={styles.heading}>
          {title} <span className={styles.count}>{items.length}</span>
        </h2>
        <ul className={styles.list}>
          {items.map(({ id, note, book }) => (
            <li key={id} className={styles.item}>
              <span className={styles.cover}>
                <BookCover
                  book={{ title: book.title, author: book.author, coverUrl: book.cover_url }}
                  fallback={
                    <GeneratedCover
                      title={book.title}
                      author={book.author}
                      genre={book.genre}
                      motif={book.cover_motif}
                    />
                  }
                />
              </span>
              <div className={styles.body}>
                <p className={styles.title}>{book.title}</p>
                {book.author ? <p className={styles.author}>{book.author}</p> : null}
                {note ? <p className={styles.note}>{note}</p> : null}
                <div className={styles.actions}>
                  <Link href={`/envies/${id}/lu`} className={styles.read}>
                    Je l’ai lu
                  </Link>
                  {kind === "pile" ? (
                    <form action={commencerLecture}>
                      <input type="hidden" name="bookId" value={book.id} />
                      <input type="hidden" name="wishId" value={id} />
                      <button type="submit" className={styles.bought}>
                        Je commence
                      </button>
                    </form>
                  ) : null}
                  {kind === "acheter" ? (
                    <form action={envieAchetee}>
                      <input type="hidden" name="wishId" value={id} />
                      <button type="submit" className={styles.bought}>
                        Acheté
                      </button>
                    </form>
                  ) : null}
                  <DeleteWishButton wishId={id} bookId={book.id} title={book.title} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
