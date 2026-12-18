import type { CoverMotif as CoverMotifName } from "@/lib/covers/hash";

const M = "var(--motif)";
const M2 = "var(--motif-2)";

/** Petit dessin géométrique au centre d'une couverture dessinée. */
export function CoverMotif({ name }: { name: CoverMotifName }) {
  return (
    <svg viewBox="0 0 100 60" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      {shapes(name)}
    </svg>
  );
}

function shapes(name: CoverMotifName) {
  switch (name) {
    case "horizon":
      return (
        <>
          <rect x="0" y="32" width="100" height="20" fill={M2} />
          <ellipse cx="50" cy="31" rx="21" ry="10" fill={M} />
        </>
      );
    case "riviere":
      return (
        <path
          d="M40 6 C62 2 70 12 58 24 C46 36 30 44 44 56 L64 56 C52 46 60 38 70 28 C82 14 74 4 58 4 Z"
          fill={M}
        />
      );
    case "barres":
      return (
        <g fill={M}>
          <rect x="12" y="26" width="16" height="30" />
          <rect x="32" y="14" width="16" height="42" />
          <rect x="52" y="22" width="16" height="34" />
          <rect x="72" y="8" width="16" height="48" />
        </g>
      );
    case "dunes":
      return (
        <>
          <ellipse cx="68" cy="16" rx="11" ry="7" fill={M} />
          <path d="M0 44 C20 26 40 28 58 40 C72 50 86 38 100 34 L100 58 L0 58 Z" fill={M2} />
        </>
      );
    case "soleil":
      return (
        <g transform="translate(50 30)">
          <g stroke={M2} strokeWidth="4" strokeLinecap="round">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <line key={angle} x1="0" y1="-19" x2="0" y2="-27" transform={`rotate(${angle})`} />
            ))}
          </g>
          <circle r="13" fill={M} />
        </g>
      );
    case "vagues":
      return (
        <g fill="none" stroke={M} strokeWidth="5" strokeLinecap="round">
          <path d="M4 14 C16 4 28 4 40 14 S64 24 76 14 S92 6 96 10" />
          <path d="M4 30 C16 20 28 20 40 30 S64 40 76 30 S92 22 96 26" />
          <path d="M4 46 C16 36 28 36 40 46 S64 56 76 46 S92 38 96 42" />
        </g>
      );
    case "lune":
      return (
        <path d="M62 6 A26 26 0 1 0 84 48 A22 22 0 1 1 62 6 Z" fill={M} transform="translate(-14 2)" />
      );
    case "montagnes":
      return (
        <>
          <ellipse cx="78" cy="12" rx="7" ry="4.5" fill={M2} />
          <path d="M0 58 L30 22 L50 44 L64 30 L100 58 Z" fill={M} />
        </>
      );
    case "barriere":
      return (
        <g fill={M}>
          <rect x="0" y="16" width="100" height="6" />
          <rect x="0" y="34" width="100" height="6" />
          <rect x="12" y="4" width="8" height="54" />
          <rect x="36" y="4" width="8" height="54" />
          <rect x="60" y="4" width="8" height="54" />
          <rect x="84" y="4" width="8" height="54" />
        </g>
      );
  }
}
