import Link from "next/link";
import { commencerLecture, mettreDeCote, noterPage } from "@/lib/books/actions";
import { progressPercent } from "@/lib/books/current";
import { startedLabel } from "@/lib/books/display";
import styles from "./CurrentReadPanel.module.css";

type Props = {
  bookId: string;
  pages: number | null;
  current: { started_on: string; current_page: number | null } | null;
};

/** Fiche du livre : lecture en cours (page, « J'ai fini », « Mettre de côté »), ou bouton pour la commencer. */
export function CurrentReadPanel({ bookId, pages, current }: Props) {
  if (!current) {
    return (
      <form action={commencerLecture} className={styles.start}>
        <input type="hidden" name="bookId" value={bookId} />
        <button type="submit" className={styles.secondary}>
          Je le lis en ce moment
        </button>
      </form>
    );
  }

  const percent = progressPercent(current.current_page, pages);
  return (
    <section className={styles.panel} aria-labelledby="lecture-en-cours">
      <h2 id="lecture-en-cours" className={styles.heading}>
        En cours
      </h2>
      <p className={styles.since}>{startedLabel(current.started_on)}</p>

      {percent !== null ? (
        <div className={styles.bar} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${percent}%` }} />
        </div>
      ) : null}

      <form action={noterPage} className={styles.pageForm}>
        <input type="hidden" name="bookId" value={bookId} />
        <label className={styles.pageLabel}>
          <span>J’en suis à la page</span>
          <input
            type="number"
            name="currentPage"
            inputMode="numeric"
            min={0}
            max={99999}
            defaultValue={current.current_page ?? ""}
            className={styles.pageInput}
          />
          {pages ? <span className={styles.total}>/ {pages}</span> : null}
        </label>
        <button type="submit" className={styles.small}>
          Noter
        </button>
      </form>

      <Link href={`/livre/${bookId}/lecture`} className={styles.primary}>
        J’ai fini !
      </Link>
      <form action={mettreDeCote}>
        <input type="hidden" name="bookId" value={bookId} />
        <button type="submit" className={styles.link}>
          Mettre de côté
        </button>
      </form>
    </section>
  );
}
