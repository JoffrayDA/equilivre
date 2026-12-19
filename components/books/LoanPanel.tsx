import { livreRendu, preterLivre } from "@/lib/books/actions";
import { loanLabel } from "@/lib/books/display";
import { TodayDate } from "./TodayDate";
import styles from "./LoanPanel.module.css";

type Props = { bookId: string; lentTo: string | null; lentOn: string | null };

/** Fiche du livre : à qui il est prêté (« Rendu »), ou formulaire pour le prêter. */
export function LoanPanel({ bookId, lentTo, lentOn }: Props) {
  if (lentTo) {
    return (
      <div className={styles.lent}>
        <p>{loanLabel(lentTo, lentOn)}</p>
        <form action={livreRendu}>
          <input type="hidden" name="bookId" value={bookId} />
          <button type="submit" className={styles.button}>
            Rendu
          </button>
        </form>
      </div>
    );
  }

  return (
    <details className={styles.details}>
      <summary>Prêter ce livre</summary>
      <form action={preterLivre} className={styles.form}>
        <input type="hidden" name="bookId" value={bookId} />
        <label className={styles.field}>
          <span>À qui ?</span>
          <input name="lentTo" required maxLength={200} autoComplete="off" placeholder="Prénom" />
        </label>
        <label className={styles.field}>
          <span>Le</span>
          <TodayDate name="lentOn" />
        </label>
        <button type="submit" className={styles.button}>
          Enregistrer le prêt
        </button>
      </form>
    </details>
  );
}
