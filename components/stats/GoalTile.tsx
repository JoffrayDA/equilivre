import { bookCountLabel } from "@/lib/books/numberWords";
import { fixerObjectif } from "@/lib/stats/actions";
import { goalProgress } from "@/lib/stats/goal";
import styles from "./GoalTile.module.css";

type Props = { year: number; done: number; target: number | null; today: Date };

/** Objectif de l'année : jauge, reste à lire, projection ; formulaire pour le fixer ou le changer. */
export function GoalTile({ year, done, target, today }: Props) {
  const g = target ? goalProgress(done, target, year, today) : null;

  return (
    <section className={styles.goal} aria-labelledby="objectif">
      <h3 id="objectif" className={styles.heading}>
        Objectif {year}
      </h3>
      {g ? (
        <>
          <div className={styles.progress}>
            <Ring percent={g.percent} done={g.done} target={g.target} />
            <p className={styles.note}>
              {g.remaining === 0 ? "Objectif atteint, bravo !" : `Encore ${bookCountLabel(g.remaining)}.`}
              {g.projected !== null && g.remaining > 0
                ? ` À ce rythme : environ ${bookCountLabel(g.projected)} au 31 décembre.`
                : ""}
            </p>
          </div>
        </>
      ) : (
        <p className={styles.note}>Combien de livres voulez-vous lire cette année ?</p>
      )}

      <details className={styles.edit} open={!g}>
        {g ? <summary>Changer l’objectif</summary> : null}
        <form action={fixerObjectif} className={styles.form}>
          <input type="hidden" name="year" value={year} />
          <label className={styles.label}>
            <input
              type="number"
              name="target"
              inputMode="numeric"
              min={1}
              max={1000}
              defaultValue={target ?? ""}
              placeholder="20"
              className={styles.input}
            />
            <span>livres</span>
          </label>
          <button type="submit" className={styles.button}>
            {g ? "Enregistrer" : "Fixer l’objectif"}
          </button>
        </form>
        {g ? <p className={styles.hint}>Videz le champ pour retirer l’objectif.</p> : null}
      </details>
    </section>
  );
}

const SIZE = 96;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Anneau d'avancement, livres lus / objectif au centre. */
function Ring({ percent, done, target }: { percent: number; done: number; target: number }) {
  return (
    <div
      className={styles.ring}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${done} livres sur ${target}, ${percent} % de l’objectif`}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" focusable="false">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} className={styles.track} strokeWidth={STROKE} />
        {percent > 0 ? (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            className={styles.arc}
            strokeWidth={STROKE}
            strokeDasharray={`${(percent / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        ) : null}
      </svg>
      <span className={styles.ringText} aria-hidden="true">
        <strong>{done}</strong>
        <span>/ {target}</span>
      </span>
    </div>
  );
}
