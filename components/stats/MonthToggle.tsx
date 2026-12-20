"use client";

import { useState } from "react";
import { MonthChart } from "./MonthChart";
import styles from "./charts.module.css";

/** Mois par mois, en livres ou en pages (une seule mesure à la fois, un seul axe). */
export function MonthToggle({ books, pages }: { books: number[]; pages: number[] }) {
  const [mode, setMode] = useState<"livres" | "pages">("livres");
  const hasPages = pages.some((p) => p > 0);

  return (
    <div className={styles.toggleBlock}>
      {hasPages ? (
        <div className={styles.switch} role="group" aria-label="Mesure">
          {(["livres", "pages"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "livres" ? "Livres" : "Pages"}
            </button>
          ))}
        </div>
      ) : null}
      {mode === "pages" && hasPages ? (
        <MonthChart perMonth={pages} unit={{ one: "page", many: "pages" }} />
      ) : (
        <MonthChart perMonth={books} />
      )}
    </div>
  );
}
