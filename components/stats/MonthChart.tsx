import styles from "./charts.module.css";

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const W = 336;
const H = 150;
const TOP = 18; // place pour les valeurs
const BOTTOM = 22; // place pour les initiales des mois
const SLOT = W / 12;
const BAR = 16;
const R = 4; // extrémité arrondie, côté données

/** Livres lus par mois : barres fines d'une seule teinte, valeur au-dessus des mois non vides. */
export function MonthChart({ perMonth }: { perMonth: number[] }) {
  const max = Math.max(1, ...perMonth);
  const plot = H - TOP - BOTTOM;
  const base = H - BOTTOM;

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-labelledby="mois-titre">
        <title id="mois-titre">Livres lus par mois</title>
        <line x1={0} x2={W} y1={base} y2={base} className={styles.baseline} />
        {perMonth.map((value, i) => {
          const x = i * SLOT + (SLOT - BAR) / 2;
          const h = (value / max) * plot;
          const r = Math.min(R, h);
          return (
            <g key={i}>
              <title>{`${MONTHS[i]} : ${value} ${value > 1 ? "livres" : "livre"}`}</title>
              {/* Zone de survol plus grande que la barre */}
              <rect x={i * SLOT} y={TOP} width={SLOT} height={plot} fill="transparent" />
              {value > 0 ? (
                <>
                  <path
                    className={styles.bar}
                    d={`M${x},${base} V${base - h + r} Q${x},${base - h} ${x + r},${base - h} H${x + BAR - r} Q${x + BAR},${base - h} ${x + BAR},${base - h + r} V${base} Z`}
                  />
                  <text x={x + BAR / 2} y={base - h - 5} className={styles.value} textAnchor="middle">
                    {value}
                  </text>
                </>
              ) : null}
              <text x={x + BAR / 2} y={H - 6} className={styles.axis} textAnchor="middle">
                {MONTHS[i][0].toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="visually-hidden">
        <caption>Livres lus par mois</caption>
        <tbody>
          {perMonth.map((value, i) => (
            <tr key={i}>
              <th scope="row">{MONTHS[i]}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
