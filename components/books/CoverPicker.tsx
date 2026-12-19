"use client";

import { useState } from "react";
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

/**
 * Choix entre la couverture dessinée et l'image trouvée, côte à côte.
 * Sans image, ou si elle ne charge pas, seule la dessinée reste (et elle est retenue).
 */
export function CoverPicker({ candidate, motif, defaultChoice, drawn, error }: Props) {
  const [choice, setChoice] = useState<CoverChoice>(defaultChoice);
  const [broken, setBroken] = useState(false);
  const hasImage = Boolean(candidate) && !broken;
  const value: CoverChoice = hasImage ? choice : "dessinee";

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
      <div hidden={value !== "dessinee"}>
        <MotifSelect defaultValue={motif} />
      </div>
      {error ? <p className={styles.error}>{error}</p> : null}
    </fieldset>
  );
}
