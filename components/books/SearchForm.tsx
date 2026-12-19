"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import styles from "./SearchForm.module.css";

/** Champ de recherche ; la recherche s'affiche dans l'URL (?q=…), le retour arrière fonctionne. */
export function SearchForm() {
  return <SearchFormView defaultValue={useSearchParams().get("q") ?? ""} />;
}

export function SearchFormView({ defaultValue }: { defaultValue: string }) {
  return (
    <Form action="/ajouter" className={styles.form} role="search">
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
      <button type="submit" className={styles.button}>
        Chercher
      </button>
    </Form>
  );
}
