"use client";

import { useState, useTransition } from "react";
import { trouverCouvertures } from "@/lib/books/coverActions";
import type { CoverChoice } from "@/lib/books/form";
import { MotifSelect } from "./MotifSelect";
import styles from "./CoverPicker.module.css";

type Props = {
  candidate: string;
  /** Gravure choisie (vide = automatique). */
  motif: string;
  defaultChoice: CoverChoice;
  /** Couverture dessinée, préparée côté serveur. */
  drawn: React.ReactNode;
  error?: string;
};

/** Lien d'image utilisable : https, longueur raisonnable. */
function imageLink(text: string): string | null {
  const value = text.trim();
  try {
    return new URL(value).protocol === "https:" && value.length <= 2000 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Choix entre la couverture dessinée et l'image trouvée, côte à côte.
 * Sans image, ou si elle ne charge pas, seule la dessinée reste (et elle est retenue).
 * « Trouver une couverture » propose d'autres images ; on peut aussi coller un lien.
 */
export function CoverPicker({ candidate: initialCandidate, motif, defaultChoice, drawn, error }: Props) {
  const [candidate, setCandidate] = useState(initialCandidate);
  const [choice, setChoice] = useState<CoverChoice>(defaultChoice);
  const [broken, setBroken] = useState(false);
  const hasImage = Boolean(candidate) && !broken;
  const value: CoverChoice = hasImage ? choice : "dessinee";

  const [found, setFound] = useState<string[] | null>(null);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [searching, startSearch] = useTransition();
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState(false);

  const pick = (url: string) => {
    setCandidate(url);
    setBroken(false);
    setChoice("image");
  };

  const search = (form: HTMLFormElement | null) => {
    const field = (name: string) => String(new FormData(form ?? undefined).get(name) ?? "");
    const book = { title: field("title"), author: field("author"), isbn: field("isbn") };
    startSearch(async () => {
      setFailed(new Set());
      setFound(await trouverCouvertures(book).catch(() => []));
    });
  };

  const applyLink = () => {
    const url = imageLink(link);
    setLinkError(!url);
    if (url) {
      pick(url);
      setLink("");
    }
  };

  const shown = (found ?? []).filter((url) => !failed.has(url));

  return (
    <fieldset className={styles.picker}>
      <input type="hidden" name="coverCandidate" value={candidate} />
      {hasImage ? null : <input type="hidden" name="coverChoice" value="dessinee" />}
      <legend className={styles.legend}>Couverture</legend>

      <div className={styles.options}>
        <label className={styles.option}>
          {hasImage ? (
            <input
              type="radio"
              name="coverChoice"
              value="dessinee"
              checked={value === "dessinee"}
              onChange={() => setChoice("dessinee")}
            />
          ) : null}
          <span className={styles.preview}>{drawn}</span>
          <span className={styles.caption}>Dessinée</span>
        </label>

        {candidate && !broken ? (
          <label className={styles.option}>
            <input
              type="radio"
              name="coverChoice"
              value="image"
              checked={value === "image"}
              onChange={() => setChoice("image")}
            />
            <span className={styles.preview}>
              {/* eslint-disable-next-line @next/next/no-img-element -- image externe, format inconnu */}
              <img
                src={candidate}
                alt="Image de couverture trouvée"
                className={styles.image}
                onError={() => setBroken(true)}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth < 10) setBroken(true);
                }}
              />
            </span>
            <span className={styles.caption}>Image</span>
          </label>
        ) : null}
      </div>

      {!hasImage ? <p className={styles.note}>Elle reprend le titre et l’auteur enregistrés.</p> : null}
      {broken && candidate ? <p className={styles.error}>Cette image ne s’affiche pas : essayez-en une autre.</p> : null}

      <div className={styles.more}>
        <button
          type="button"
          className={styles.find}
          disabled={searching}
          onClick={(e) => search(e.currentTarget.form)}
        >
          {searching ? "Recherche…" : found ? "Chercher à nouveau" : "Trouver une couverture"}
        </button>

        {found && !searching ? (
          shown.length > 0 ? (
            <ul className={styles.found} aria-label="Couvertures trouvées">
              {shown.map((url) => (
                <li key={url}>
                  <button
                    type="button"
                    className={styles.foundItem}
                    aria-pressed={value === "image" && candidate === url}
                    onClick={() => pick(url)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- image externe, format inconnu */}
                    <img
                      src={url}
                      alt="Couverture possible"
                      loading="lazy"
                      onError={() => setFailed((f) => new Set(f).add(url))}
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth < 10) setFailed((f) => new Set(f).add(url));
                      }}
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.note}>Aucune couverture trouvée. Collez le lien d’une image ci-dessous.</p>
          )
        ) : null}

        <label className={styles.linkLabel} htmlFor="cover-link">
          Ou collez le lien d’une image
        </label>
        <div className={styles.linkRow}>
          <input
            id="cover-link"
            type="url"
            inputMode="url"
            value={link}
            placeholder="https://…"
            autoComplete="off"
            className={styles.link}
            onChange={(e) => {
              setLink(e.target.value);
              setLinkError(false);
            }}
            onKeyDown={(e) => {
              // Entrée ne doit pas envoyer tout le formulaire.
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
          />
          <button type="button" className={styles.linkButton} disabled={!link.trim()} onClick={applyLink}>
            Utiliser
          </button>
        </div>
        {linkError ? <p className={styles.error}>Ce lien doit commencer par https://</p> : null}
        <p className={styles.hint}>Sur le téléphone : appui long sur une image → « Copier l’adresse de l’image ».</p>
      </div>
      <div hidden={value !== "dessinee"}>
        <MotifSelect defaultValue={motif} />
      </div>
      {error ? <p className={styles.error}>{error}</p> : null}
    </fieldset>
  );
}
