"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { creerLivre, modifierLivre, type BookFormState } from "@/lib/books/actions";
import type { BookFormField, BookFormValues, DateMode } from "@/lib/books/form";
import { FORMATS, GENRES } from "@/lib/books/labels";
import styles from "./BookForm.module.css";

type Props = {
  mode: "create" | "edit";
  initial: BookFormValues;
  bookId?: string;
  readingId?: string;
  cancelHref: string;
};

const DATE_MODES: ReadonlyArray<{ value: DateMode; label: string }> = [
  { value: "complete", label: "Date" },
  { value: "annee", label: "Année seule" },
  { value: "inconnue", label: "Inconnue" },
];

export function BookForm({ mode, initial, bookId, readingId, cancelHref }: Props) {
  const [state, action, pending] = useActionState<BookFormState, FormData>(
    mode === "create" ? creerLivre : modifierLivre,
    { values: initial, errors: {}, formError: null, attempt: 0 },
  );

  // La clé recrée le formulaire après chaque envoi refusé, avec les valeurs saisies.
  return (
    <form key={state.attempt} action={action} className={styles.form} noValidate>
      {bookId ? <input type="hidden" name="bookId" value={bookId} /> : null}
      {readingId ? <input type="hidden" name="readingId" value={readingId} /> : null}
      <input type="hidden" name="isbn" value={state.values.isbn} />
      <input type="hidden" name="source" value={state.values.source} />
      <input type="hidden" name="sourceId" value={state.values.sourceId} />
      <Fields state={state} isCreate={mode === "create"} />

      {state.formError ? (
        <p className={styles.formError} role="alert">
          {state.formError}
        </p>
      ) : null}

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? "Enregistrement…" : mode === "create" ? "Ajouter le livre" : "Enregistrer"}
        </button>
        <Link href={cancelHref} className={styles.cancel}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

function Fields({ state, isCreate }: { state: BookFormState; isCreate: boolean }) {
  const v = state.values;
  const [dateMode, setDateMode] = useState<DateMode>(v.dateMode);
  const [rating, setRating] = useState(v.rating);
  const dateRef = useRef<HTMLInputElement>(null);

  // Nouveau livre : date de fin proposée = aujourd'hui (calculée dans le navigateur).
  useEffect(() => {
    if (isCreate && dateRef.current && !dateRef.current.value) {
      dateRef.current.value = new Date().toLocaleDateString("sv-SE");
    }
  }, [isCreate]);

  const err = (field: BookFormField) =>
    state.errors[field] ? (
      <p id={`${field}-error`} className={styles.error}>
        {state.errors[field]}
      </p>
    ) : null;
  const describedBy = (field: BookFormField) => (state.errors[field] ? `${field}-error` : undefined);

  return (
    <>
      <label className={styles.field}>
        <span className={styles.label}>
          Titre <span className={styles.required}>obligatoire</span>
        </span>
        <input
          name="title"
          defaultValue={v.title}
          required
          maxLength={500}
          autoFocus={isCreate}
          aria-invalid={Boolean(state.errors.title)}
          aria-describedby={describedBy("title")}
        />
        {err("title")}
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Auteur</span>
        <input name="author" defaultValue={v.author} maxLength={300} autoComplete="off" />
        {err("author")}
      </label>

      <fieldset className={styles.field}>
        <legend className={styles.label}>Date de fin</legend>
        <div className={styles.segmented}>
          {DATE_MODES.map((m) => (
            <label key={m.value}>
              <input
                type="radio"
                name="dateMode"
                value={m.value}
                checked={dateMode === m.value}
                onChange={() => setDateMode(m.value)}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </div>
        <input
          ref={dateRef}
          type="date"
          name="finishedOn"
          defaultValue={v.finishedOn}
          hidden={dateMode !== "complete"}
          aria-label="Date de fin"
          aria-invalid={Boolean(state.errors.finishedOn)}
          aria-describedby={describedBy("finishedOn")}
        />
        <input
          type="number"
          name="finishedYear"
          inputMode="numeric"
          placeholder="Ex. 2024"
          defaultValue={v.finishedYear}
          hidden={dateMode !== "annee"}
          aria-label="Année de fin"
          aria-invalid={Boolean(state.errors.finishedYear)}
          aria-describedby={describedBy("finishedYear")}
        />
        {dateMode === "complete" ? err("finishedOn") : null}
        {dateMode === "annee" ? err("finishedYear") : null}
      </fieldset>

      <fieldset className={styles.field}>
        <legend className={styles.label}>Format</legend>
        <div className={styles.segmented}>
          {[{ value: "", label: "—" }, ...FORMATS].map((f) => (
            <label key={f.value || "aucun"}>
              <input type="radio" name="format" value={f.value} defaultChecked={v.format === f.value} />
              <span>{f.label}</span>
            </label>
          ))}
        </div>
        {err("format")}
      </fieldset>

      <fieldset className={styles.field}>
        <legend className={styles.label}>Note</legend>
        <div className={styles.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} title={`${n} sur 5`}>
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === String(n)}
                onChange={() => setRating(String(n))}
                aria-label={`${n} sur 5`}
              />
              <span aria-hidden="true" data-on={Number(rating) >= n || undefined}>
                ★
              </span>
            </label>
          ))}
          <label className={styles.noRating}>
            <input type="radio" name="rating" value="" checked={rating === ""} onChange={() => setRating("")} />
            <span>Sans note</span>
          </label>
        </div>
        {err("rating")}
      </fieldset>

      <label className={styles.check}>
        <input type="checkbox" name="favorite" defaultChecked={v.favorite} />
        <span>Coup de cœur</span>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Genre</span>
        <select name="genre" defaultValue={v.genre}>
          <option value="">—</option>
          {GENRES.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        {err("genre")}
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Nombre de pages</span>
        <input
          type="number"
          name="pages"
          inputMode="numeric"
          min={1}
          defaultValue={v.pages}
          aria-invalid={Boolean(state.errors.pages)}
          aria-describedby={describedBy("pages")}
        />
        {err("pages")}
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Commentaire</span>
        <textarea name="comment" rows={4} defaultValue={v.comment} maxLength={5000} />
        {err("comment")}
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Image de couverture (adresse https://)</span>
        <input
          type="url"
          name="coverUrl"
          inputMode="url"
          defaultValue={v.coverUrl}
          placeholder="Facultatif"
          aria-invalid={Boolean(state.errors.coverUrl)}
          aria-describedby={describedBy("coverUrl")}
        />
        {err("coverUrl")}
      </label>
    </>
  );
}
