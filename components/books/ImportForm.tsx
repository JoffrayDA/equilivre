"use client";

import { useActionState } from "react";
import { importer, type ImportState } from "@/lib/books/importAction";
import styles from "./ImportForm.module.css";

/** Envoi d'un fichier CSV à importer, avec le bilan de l'import. */
export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importer, { message: null, error: null });
  return (
    <form action={action} className={styles.form}>
      <input type="file" name="fichier" accept=".csv,text/csv" required className={styles.file} />
      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? "Import en cours…" : "Importer"}
      </button>
      {state.message ? (
        <p className={styles.ok} role="status">
          {state.message}
        </p>
      ) : null}
      {state.error ? (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
