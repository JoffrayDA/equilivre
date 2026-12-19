"use client";

import Form from "next/form";
import { useRef } from "react";
import type { LibraryParams } from "@/lib/books/library";
import { LIBRARY_SORTS } from "@/lib/books/library";
import { FORMATS, GENRES } from "@/lib/books/labels";
import styles from "./LibraryFilters.module.css";

/** Recherche, filtres et tri ; appliqués dès qu'ils changent, gardés dans l'URL. */
export function LibraryFilters({ params }: { params: LibraryParams }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <Form ref={formRef} action="/bibliotheque" replace className={styles.filters} role="search">
      <label className="visually-hidden" htmlFor="biblio-q">
        Chercher un titre ou un auteur
      </label>
      <input
        id="biblio-q"
        type="search"
        name="q"
        defaultValue={params.q}
        placeholder="Titre ou auteur"
        enterKeyHint="search"
        autoComplete="off"
        className={styles.search}
      />

      <div className={styles.row}>
        <label className={styles.select}>
          <span className="visually-hidden">Genre</span>
          <select name="genre" defaultValue={params.genre} onChange={submit}>
            <option value="">Tous les genres</option>
            {GENRES.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.select}>
          <span className="visually-hidden">Format</span>
          <select name="format" defaultValue={params.format} onChange={submit}>
            <option value="">Tous formats</option>
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.check}>
          <input type="checkbox" name="coeur" value="1" defaultChecked={params.coeur} onChange={submit} />
          <span>Coups de cœur</span>
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="pretes" value="1" defaultChecked={params.pretes} onChange={submit} />
          <span>Prêtés</span>
        </label>
        <label className={styles.select}>
          <span className={styles.sortLabel}>Trier par</span>
          <select name="tri" defaultValue={params.tri} onChange={submit}>
            {LIBRARY_SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </Form>
  );
}
