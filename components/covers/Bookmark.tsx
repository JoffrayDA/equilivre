import styles from "./covers.module.css";

/** Coup de cœur : marque-page rouge (Papier crème) ou cœur (Moderne), selon le thème. */
export function Bookmark() {
  return (
    <>
      <svg className={styles.bookmark} viewBox="0 0 14 28" aria-hidden="true" focusable="false">
        <path d="M0.75 0 V27 L7 21.5 L13.25 27 V0" fill="var(--color-bookmark)" stroke="var(--color-bg)" strokeWidth="1" />
      </svg>
      <svg className={styles.heart} viewBox="0 0 24 22" aria-hidden="true" focusable="false">
        <path
          d="M12 21s-9-5.6-9-12.2C3 5 5.6 2.5 8.6 2.5c1.6 0 2.7.7 3.4 1.8.7-1.1 1.8-1.8 3.4-1.8 3 0 5.6 2.5 5.6 6.3C21 15.4 12 21 12 21z"
          fill="var(--color-bookmark)"
          stroke="#0e0e10"
          strokeWidth="1.2"
        />
      </svg>
    </>
  );
}
