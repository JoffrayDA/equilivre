import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteWishButton } from "@/components/books/DeleteBookButton";
import { BookCover } from "@/components/covers/BookCover";
import { GeneratedCover } from "@/components/covers/GeneratedCover";
import { PageTitle } from "@/components/layout/PageTitle";
import { envieAchetee } from "@/lib/books/actions";
import { getWishes } from "@/lib/books/queries";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "À acheter" };

export default function AAcheterPage() {
  return (
    <>
      <PageTitle>À acheter</PageTitle>
      <Link href="/envies/chercher" className={styles.add}>
        Ajouter un livre à la liste
      </Link>
      <Suspense fallback={<p className={styles.muted}>Chargement…</p>}>
        <ShoppingList />
      </Suspense>
    </>
  );
}

/** La liste de la librairie : livres conseillés ou repérés, pas encore achetés. */
async function ShoppingList() {
  const items = (await getWishes()).filter((w) => w.kind === "acheter");
  if (items.length === 0) {
    return (
      <p className={styles.muted}>
        Rien à acheter pour l’instant. Notez ici les livres qu’on vous conseille ou que vous repérez : en librairie,
        vous n’aurez qu’à cocher « Acheté ».
      </p>
    );
  }

  return (
    <>
      <p className={styles.summary}>{items.length > 1 ? `${items.length} livres` : "Un livre"} à trouver</p>
      <ul className={styles.list}>
        {items.map(({ id, note, book }) => (
          <li key={id} className={styles.item}>
            <Link href={`/livre/${book.id}`} className={styles.cover} tabIndex={-1} aria-hidden="true">
              <BookCover
                book={{ title: book.title, author: book.author, coverUrl: book.cover_url }}
                fallback={
                  <GeneratedCover title={book.title} author={book.author} genre={book.genre} motif={book.cover_motif} />
                }
              />
            </Link>
            <div className={styles.body}>
              <Link href={`/livre/${book.id}`} className={styles.title}>
                {book.title}
              </Link>
              {book.author ? <p className={styles.author}>{book.author}</p> : null}
              {note ? <p className={styles.note}>{note}</p> : null}
              <div className={styles.actions}>
                <form action={envieAchetee}>
                  <input type="hidden" name="wishId" value={id} />
                  <button type="submit" className={styles.bought}>
                    Acheté
                  </button>
                </form>
                <Link href={`/envies/${id}/lu`} className={styles.read}>
                  Je l’ai lu
                </Link>
                <DeleteWishButton wishId={id} bookId={book.id} title={book.title} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
