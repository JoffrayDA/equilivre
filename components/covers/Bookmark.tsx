import styles from "./covers.module.css";

/** Marque-page rouge posé sur la couverture : signale un coup de cœur. */
export function Bookmark() {
  return (
    <svg className={styles.bookmark} viewBox="0 0 14 28" aria-hidden="true" focusable="false">
      <path d="M0.75 0 V27 L7 21.5 L13.25 27 V0" fill="var(--color-bookmark)" stroke="var(--color-bg)" strokeWidth="1" />
    </svg>
  );
}
