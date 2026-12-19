"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  creerEnvie,
  creerLivre,
  enregistrerLecture,
  marquerLu,
  modifierLivre,
  type BookFormState,
} from "@/lib/books/actions";
import type { BookFormField, BookFormValues, DateMode, ReadingStatus } from "@/lib/books/form";
import { FORMATS, GENRES } from "@/lib/books/labels";
import { CoverPicker } from "./CoverPicker";
import styles from "./BookForm.module.css";

/**
 * create = livre + première lecture ; book = livre seul ; reading = une lecture seule ;
 * wish = livre + envie ; wishRead = « Je l'ai lu » (l'envie devient une lecture).
 */
type Mode = "create" | "book" | "reading" | "wish" | "wishRead";

type Props = {
  mode: Mode;
  initial: BookFormValues;
  bookId?: string;
  /** Mode reading : lecture modifiée ; absent = nouvelle lecture. */
  readingId?: string;
  /** Mode wishRead : l'envie lue. */
  wishId?: string;
  cancelHref: string;
  /** Couverture dessinée (rendue côté serveur) pour le choix de couverture. */
  drawnCover?: React.ReactNode;
};

const ACTIONS = {
  create: creerLivre,
  book: modifierLivre,
  reading: enregistrerLecture,
  wish: creerEnvie,
  wishRead: marquerLu,
};

const WISH_KINDS = [
  { value: "acheter", label: "À acheter" },
  { value: "pile", label: "Je l’ai, pas lu" },
] as const;

const READING_STATUSES: ReadonlyArray<{ value: ReadingStatus; label: string }> = [
  { value: "lu", label: "Déjà lu" },
  { value: "en_cours", label: "En cours" },
];

const DATE_MODES: ReadonlyArray<{ value: DateMode; label: string }> = [
  { value: "complete", label: "Date" },
  { value: "annee", label: "Année seule" },
  { value: "inconnue", label: "Inconnue" },
];

export function BookForm({ mode, initial, bookId, readingId, wishId, cancelHref, drawnCover }: Props) {
  const [state, action, pending] = useActionState<BookFormState, FormData>(ACTIONS[mode], {
    values: initial,
    errors: {},
    formError: null,
    duplicate: null,
    attempt: 0,
  });
  const submitLabel = {
    create: "Ajouter le livre",
    book: "Enregistrer",
    reading: readingId ? "Enregistrer" : "Ajouter cette lecture",
    wish: "Ajouter à mes envies",
    wishRead: "Ranger dans ma bibliothèque",
  }[mode];
  const hasBook = mode === "create" || mode === "book" || mode === "wish";
  const hasReading = mode === "create" || mode === "reading" || mode === "wishRead";

  // La clé recrée le formulaire après chaque envoi refusé, avec les valeurs saisies.
  return (
    <form key={state.attempt} action={action} className={styles.form} noValidate>
      {bookId ? <input type="hidden" name="bookId" value={bookId} /> : null}
      {readingId ? <input type="hidden" name="readingId" value={readingId} /> : null}
      {wishId ? <input type="hidden" name="wishId" value={wishId} /> : null}
      {hasBook ? (
        <BookFields state={state} autoFocus={mode === "create" || mode === "wish"} askPages={mode !== "wish"} />
      ) : null}
      {mode === "create" ? (
        <StatusAndReading state={state} />
      ) : hasReading ? (
        <ReadingFields state={state} proposeToday={!readingId} />
      ) : null}
      {mode === "wish" ? <WishFields state={state} /> : null}
      {hasBook ? (
        <CoverPicker
          candidate={state.values.coverCandidate}
          motif={state.values.coverMotif}
          defaultChoice={state.values.coverChoice}
          drawn={drawnCover}
          error={state.errors.coverChoice}
        />
      ) : null}

      {state.formError ? (
        <p className={styles.formError} role="alert">
          {state.formError}
        </p>
      ) : null}

      {state.duplicate ? (
        <div className={styles.duplicate} role="alert">
          <input type="hidden" name="existingBookId" value={state.duplicate.id} />
          <p>
            « {state.duplicate.title} »{state.duplicate.author ? ` de ${state.duplicate.author}` : ""} est déjà
            enregistré (bibliothèque ou envies). L’ajouter comme une lecture de ce livre ?
          </p>
          <button type="submit" name="doublon" value="relecture" className={styles.submit} disabled={pending}>
            Oui, ajouter la lecture
          </button>
          <button type="submit" name="doublon" value="nouveau" className={styles.secondary} disabled={pending}>
            Non, créer un autre livre
          </button>
        </div>
      ) : null}

      <div className={styles.actions}>
        {state.duplicate ? null : (
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? "Enregistrement…" : submitLabel}
          </button>
        )}
        <Link href={cancelHref} className={styles.cancel}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

type FieldProps = { state: BookFormState };

function useFieldHelpers({ state }: FieldProps) {
  const err = (field: BookFormField) =>
    state.errors[field] ? (
      <p id={`${field}-error`} className={styles.error}>
        {state.errors[field]}
      </p>
    ) : null;
  const describedBy = (field: BookFormField) => (state.errors[field] ? `${field}-error` : undefined);
  return { err, describedBy };
}

/**
 * Le livre : titre, auteur, genre, pages (et son origine, en champs cachés).
 * Pour une envie, on n'a pas le livre en main : pas de champ pages (la valeur trouvée en recherche est gardée).
 */
function BookFields({
  state,
  autoFocus = false,
  askPages = true,
}: FieldProps & { autoFocus?: boolean; askPages?: boolean }) {
  const v = state.values;
  const { err, describedBy } = useFieldHelpers({ state });

  return (
    <>
      <input type="hidden" name="isbn" value={v.isbn} />
      <input type="hidden" name="source" value={v.source} />
      <input type="hidden" name="sourceId" value={v.sourceId} />
      <label className={styles.field}>
        <span className={styles.label}>
          Titre <span className={styles.required}>obligatoire</span>
        </span>
        <input
          name="title"
          defaultValue={v.title}
          required
          maxLength={500}
          autoFocus={autoFocus}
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

      <details className={styles.field} open={Boolean(v.series || state.errors.series || state.errors.seriesIndex)}>
        <summary className={styles.label}>Série (facultatif)</summary>
        <div className={styles.seriesRow}>
          <label className={styles.seriesName}>
            <span className="visually-hidden">Nom de la série</span>
            <input
              name="series"
              defaultValue={v.series}
              maxLength={300}
              placeholder="Nom de la série"
              autoComplete="off"
              aria-invalid={Boolean(state.errors.series)}
              aria-describedby={describedBy("series")}
            />
          </label>
          <label className={styles.seriesIndex}>
            <span>Tome</span>
            <input
              name="seriesIndex"
              inputMode="decimal"
              defaultValue={v.seriesIndex}
              placeholder="1"
              aria-invalid={Boolean(state.errors.seriesIndex)}
              aria-describedby={describedBy("seriesIndex")}
            />
          </label>
        </div>
        {err("series")}
        {err("seriesIndex")}
      </details>

      {askPages ? (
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
      ) : (
        <input type="hidden" name="pages" value={v.pages} />
      )}
    </>
  );
}

/** Une envie : à acheter ou déjà chez moi, note libre. */
function WishFields({ state }: FieldProps) {
  const v = state.values;
  const { err } = useFieldHelpers({ state });
  return (
    <>
      <fieldset className={styles.field}>
        <legend className={styles.label}>Envie</legend>
        <div className={styles.segmented}>
          {WISH_KINDS.map((k) => (
            <label key={k.value}>
              <input type="radio" name="wishKind" value={k.value} defaultChecked={v.wishKind === k.value} />
              <span>{k.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className={styles.field}>
        <span className={styles.label}>Note</span>
        <textarea
          name="wishNote"
          rows={2}
          defaultValue={v.wishNote}
          maxLength={2000}
          placeholder="Conseillé par…, à offrir…"
        />
        {err("wishNote")}
      </label>
    </>
  );
}

/** Ajout d'un livre : « Déjà lu » (avec sa lecture) ou « En cours » (rien d'autre à remplir). */
function StatusAndReading({ state }: FieldProps) {
  const [status, setStatus] = useState<ReadingStatus>(state.values.readingStatus);
  return (
    <>
      <fieldset className={styles.field}>
        <legend className={styles.label}>Ce livre</legend>
        <div className={styles.segmented}>
          {READING_STATUSES.map((s) => (
            <label key={s.value}>
              <input
                type="radio"
                name="readingStatus"
                value={s.value}
                checked={status === s.value}
                onChange={() => setStatus(s.value)}
              />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {status === "lu" ? <ReadingFields state={state} proposeToday /> : null}
    </>
  );
}

/** Une lecture : date de fin, format, note, coup de cœur, commentaire. */
function ReadingFields({ state, proposeToday }: FieldProps & { proposeToday: boolean }) {
  const v = state.values;
  const { err, describedBy } = useFieldHelpers({ state });
  const [dateMode, setDateMode] = useState<DateMode>(v.dateMode);
  const [rating, setRating] = useState(v.rating);
  const dateRef = useRef<HTMLInputElement>(null);

  // Nouvelle lecture : date de fin proposée = aujourd'hui (calculée dans le navigateur).
  useEffect(() => {
    if (proposeToday && dateRef.current && !dateRef.current.value) {
      dateRef.current.value = new Date().toLocaleDateString("sv-SE");
    }
  }, [proposeToday]);

  return (
    <>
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
        <span className={styles.label}>Commentaire</span>
        <textarea name="comment" rows={4} defaultValue={v.comment} maxLength={5000} />
        {err("comment")}
      </label>

    </>
  );
}
