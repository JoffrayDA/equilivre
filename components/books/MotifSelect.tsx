"use client";

import { useState } from "react";
import { CoverMotif } from "@/components/covers/CoverMotif";
import { COVER_MOTIFS, MOTIFS, isCoverMotif } from "@/lib/covers/motifs";
import styles from "./MotifSelect.module.css";

const SORTED = [...COVER_MOTIFS].sort((a, b) => MOTIFS[a].label.localeCompare(MOTIFS[b].label, "fr"));

/** Choix de la gravure de la couverture dessinée, avec aperçu. Vide = automatique (titre, genre). */
export function MotifSelect({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(isCoverMotif(defaultValue) ? defaultValue : "");
  return (
    <label className={styles.field}>
      <span className={styles.label}>Gravure</span>
      <span className={styles.row}>
        <select name="coverMotif" value={value} onChange={(e) => setValue(e.target.value)}>
          <option value="">Automatique (selon le titre et le genre)</option>
          {SORTED.map((m) => (
            <option key={m} value={m}>
              {MOTIFS[m].label}
            </option>
          ))}
        </select>
        <span className={styles.preview} aria-hidden="true">
          {isCoverMotif(value) ? <CoverMotif name={value} /> : <span className={styles.auto}>auto</span>}
        </span>
      </span>
    </label>
  );
}
