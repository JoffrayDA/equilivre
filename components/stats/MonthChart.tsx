import styles from "./charts.module.css";

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const W = 336;
const H = 150;
const TOP = 18; // place pour les valeurs
const BOTTOM = 22; // place pour les initiales des mois
const SLOT = W / 12;
const BAR = 16;
const R = 4; // extrémité arrondie, côté données

type Unit = { one: string; many: string };

/** Valeur courte au-dessus d'une barre : 1 250 → « 1,3k ». */
function short(value: number): string {
  return value >= 1000 ? `${(value / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}k` : String(value);
}

/** Livres (ou pages) par mois : barres fines d'une seule teinte, valeur au-dessus des mois non vides. */
export function MonthChart({ perMonth, unit = { one: "livre", many: "livres" } }: { perMonth: number[]; unit?: Unit }) {
  const title = `${unit.many[0].toUpperCase()}${unit.many.slice(1)} lus par mois`;
  const max = Math.max(1, ...perMonth);
  const plot = H - TOP - BOTTOM;
  const base = H - BOTTOM;

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={title}>
        <title>{title}</title>
        <line x1={0} x2={W} y1={base} y2={base} className={styles.baseline} />
        {perMonth.map((value, i) => {
          const x = i * SLOT + (SLOT - BAR) / 2;
          const h = (value / max) * plot;
          const r = Math.min(R, h);
          return (
            <g key={i}>
              <title>{`${MONTHS[i]} : ${value.toLocaleString("fr-FR")} ${value > 1 ? unit.many : unit.one}`}</title>
              {/* Zone de survol plus grande que la barre */}
              <rect x={i * SLOT} y={TOP} width={SLOT} height={plot} fill="transparent" />
              {value > 0 ? (
                <>
                  <path
                    className={styles.bar}
                    d={`M${x},${base} V${base - h + r} Q${x},${base - h} ${x + r},${base - h} H${x + BAR - r} Q${x + BAR},${base - h} ${x + BAR},${base - h + r} V${base} Z`}
                  />
                  <text x={x + BAR / 2} y={base - h - 5} className={styles.value} textAnchor="middle">
                    {short(value)}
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
        <caption>{title}</caption>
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
