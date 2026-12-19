"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { BarcodeScanner } from "./BarcodeScanner";
import styles from "./SearchForm.module.css";

/** Champ de recherche ; la recherche s'affiche dans l'URL (?q=…), le retour arrière fonctionne. */
export function SearchForm({ action }: { action: string }) {
  return <SearchFormView action={action} defaultValue={useSearchParams().get("q") ?? ""} />;
}

export function SearchFormView({ action, defaultValue }: { action: string; defaultValue: string }) {
  return (
    <Form action={action} className={styles.form} role="search">
      <label htmlFor="recherche" className="visually-hidden">
        Titre, auteur ou ISBN
      </label>
      <input
        id="recherche"
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="Titre, auteur ou ISBN"
        enterKeyHint="search"
        autoComplete="off"
        autoFocus={!defaultValue}
        className={styles.input}
      />
      <BarcodeScanner action={action} />
      <button type="submit" className={styles.button}>
        Chercher
      </button>
    </Form>
  );
}
