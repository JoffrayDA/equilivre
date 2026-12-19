import styles from "./charts.module.css";

/** Genres de l'année : barres horizontales d'une seule teinte, nom et nombre écrits. */
export function GenreChart({ genres }: { genres: { label: string; count: number }[] }) {
  const max = Math.max(1, ...genres.map((g) => g.count));
  return (
    <ul className={styles.genres}>
      {genres.map((g) => (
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
