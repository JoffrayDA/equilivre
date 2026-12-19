"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  applyCoverMode,
  applyTheme,
  COVER_MODES,
  COVERS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  THEMES,
  type CoverMode,
  type Theme,
} from "@/lib/theme";
import styles from "./SettingsMenu.module.css";

/** Réglages : choix du thème (mémorisé sur cet appareil), mes données, et déconnexion (passée en enfant). */
export function SettingsMenu({ children }: { children: React.ReactNode }) {
  // Lu à l'ouverture seulement : le thème est posé par un script avant l'affichage.
  const [theme, setTheme] = useState<Theme | null>(null);
  const [covers, setCovers] = useState<CoverMode | null>(null);

  // Couleur de la barre du téléphone : certaines balises arrivent après le script de thème.
  useEffect(() => {
    applyTheme(document.documentElement.dataset.theme === "moderne" ? "moderne" : "creme");
  }, []);

  const choose = (value: Theme) => {
    setTheme(value);
    applyTheme(value);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {}
  };

  const chooseCovers = (value: CoverMode) => {
    setCovers(value);
    applyCoverMode(value);
    try {
      localStorage.setItem(COVERS_STORAGE_KEY, value);
    } catch {}
  };

  return (
    <details
      className={styles.menu}
      onToggle={(e) => {
        if (e.currentTarget.open) {
          setTheme(document.documentElement.dataset.theme === "moderne" ? "moderne" : "creme");
          setCovers(document.documentElement.dataset.covers === "gravures" ? "gravures" : "images");
        }
      }}
    >
      <summary className={styles.button} aria-label="Réglages">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </summary>
      <div className={styles.panel}>
        <fieldset className={styles.themes}>
          <legend className={styles.legend}>Thème</legend>
          {THEMES.map((t) => (
            <label key={t.value} className={styles.option}>
              <input
                type="radio"
                name="theme"
                value={t.value}
                checked={theme === t.value}
                onChange={() => choose(t.value)}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className={styles.themes}>
          <legend className={styles.legend}>Couvertures</legend>
          {COVER_MODES.map((m) => (
            <label key={m.value} className={styles.option}>
              <input
                type="radio"
                name="covers"
                value={m.value}
                checked={covers === m.value}
                onChange={() => chooseCovers(m.value)}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </fieldset>
        <Link href="/donnees" className={styles.link}>
          Mes données (sauvegarde, import)
        </Link>
        <div className={styles.logout}>{children}</div>
      </div>
    </details>
  );
}
