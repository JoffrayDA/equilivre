import styles from "./charts.module.css";

/** Répartition (genres, formats) : barres horizontales d'une seule teinte, nom et nombre écrits. */
export function BarList({ items }: { items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((g) => g.count));
  return (
    <ul className={styles.genres}>
      {items.map((g) => (
        <li key={g.label} className={styles.genre}>
          <span className={styles.genreLabel}>{g.label}</span>
          <span className={styles.genreTrack} aria-hidden="true">
            <span className={styles.genreBar} style={{ width: `${(g.count / max) * 100}%` }} />
          </span>
          <span className={styles.genreCount}>{g.count}</span>
        </li>
      ))}
    </ul>
  );
}
