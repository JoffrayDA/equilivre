"use client";

import Form from "next/form";
import { useRef, useState } from "react";
import type { LibraryParams } from "@/lib/books/library";
import { LIBRARY_SORTS } from "@/lib/books/library";
import { FORMATS, GENRES } from "@/lib/books/labels";
import styles from "./LibraryFilters.module.css";

/**
 * Bouton « Filtrer » qui déplie recherche, filtres et tri ; appliqués dès qu'ils changent,
 * gardés dans l'URL (onglet compris). Replié par défaut.
 */
export function LibraryFilters({ params }: { params: LibraryParams }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();
  const active = [params.q, params.genre, params.format, params.coeur, params.pretes, params.tri !== "date"].filter(
    Boolean,
  ).length;
  // Reste ouvert après un changement (le composant est recréé à chaque nouvelle URL).
  const [open, setOpen] = useState(active > 0);

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="biblio-filtres"
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        Filtrer
        {active > 0 ? <span className={styles.badge}>{active}</span> : null}
      </button>

      {open ? (
        <Form ref={formRef} id="biblio-filtres" action="/" replace className={styles.filters} role="search">
          {params.statut !== "lus" ? <input type="hidden" name="statut" value={params.statut} /> : null}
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
          </div>

          <label className={styles.select}>
            <span className={styles.sortLabel}>Trier</span>
            <select name="tri" defaultValue={params.tri} onChange={submit}>
              {LIBRARY_SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </Form>
      ) : null}
    </>
  );
}
