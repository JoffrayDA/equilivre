"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { supprimerLivre } from "@/lib/books/actions";
import styles from "./DeleteBookButton.module.css";

/** Suppression en deux temps : « Supprimer », puis confirmation explicite. */
export function DeleteBookButton({ bookId, title }: { bookId: string; title: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className={styles.ask} onClick={() => setConfirming(true)}>
        Supprimer ce livre
      </button>
    );
  }

  return (
    <form action={supprimerLivre} className={styles.confirm} role="alertdialog" aria-labelledby="confirm-delete">
      <input type="hidden" name="bookId" value={bookId} />
      <p id="confirm-delete">
        Supprimer « {title} » et toutes ses lectures ? Cette action est définitive.
      </p>
      <div className={styles.buttons}>
        <ConfirmButton />
        <button type="button" className={styles.cancel} onClick={() => setConfirming(false)} autoFocus>
          Annuler
        </button>
      </div>
    </form>
  );
}

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.danger} disabled={pending}>
      {pending ? "Suppression…" : "Oui, supprimer"}
    </button>
  );
}
