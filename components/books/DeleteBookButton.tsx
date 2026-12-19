"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { supprimerLecture, supprimerLivre } from "@/lib/books/actions";
import styles from "./DeleteBookButton.module.css";

/** Suppression du livre et de toutes ses lectures. */
export function DeleteBookButton({ bookId, title }: { bookId: string; title: string }) {
  return (
    <ConfirmDelete
      action={supprimerLivre}
      fields={{ bookId }}
      askLabel="Supprimer ce livre"
      question={`Supprimer « ${title} » et toutes ses lectures ? Cette action est définitive.`}
    />
  );
}

/** Suppression d'une seule lecture (le livre et ses autres lectures restent). */
export function DeleteReadingButton({ bookId, readingId }: { bookId: string; readingId: string }) {
  return (
    <ConfirmDelete
      action={supprimerLecture}
      fields={{ bookId, readingId }}
      askLabel="Supprimer cette lecture"
      question="Supprimer cette lecture ? Le livre et ses autres lectures sont conservés."
    />
  );
}

type ConfirmDeleteProps = {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string>;
  askLabel: string;
  question: string;
};

/** Suppression en deux temps : le bouton, puis une confirmation explicite. */
function ConfirmDelete({ action, fields, askLabel, question }: ConfirmDeleteProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className={styles.ask} onClick={() => setConfirming(true)}>
        {askLabel}
      </button>
    );
  }

  return (
    <form action={action} className={styles.confirm} role="alertdialog" aria-labelledby="confirm-delete">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <p id="confirm-delete">{question}</p>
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
