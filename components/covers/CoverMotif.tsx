import type { ReactNode } from "react";
import type { CoverMotif as CoverMotifName } from "@/lib/covers/hash";

const M = "var(--motif)";
const M2 = "var(--motif-2)";
/** Couleur du fond : sert à « graver » des détails dans les formes. */
const BG = "var(--bg)";

/** Petit dessin au centre d'une couverture dessinée, façon linogravure. */
export function CoverMotif({ name }: { name: CoverMotifName }) {
  return (
    <svg viewBox="0 0 100 60" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      {shapes(name)}
    </svg>
  );
}

/** Rayons répartis entre deux angles (en degrés, 0 = vers le haut), autour de l'origine. */
function rays(count: number, inner: number, outer: number, from: number, to: number): ReactNode[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = from + ((to - from) * (i + 0.5)) / count;
    return <line key={i} x1="0" y1={-inner} x2="0" y2={-outer} transform={`rotate(${angle})`} />;
  });
}

/** Hirondelle centrée sur l'origine, ailes déployées. */
function Swallow({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M-12 -3 C-7 -4 -3 -2 0 2 C3 -2 7 -4 12 -3 C7 -1 3 2 1 6 L0 9 L-1 6 C-3 2 -7 -1 -12 -3 Z"
    />
  );
}

/** Étoile à quatre branches. */
function Sparkle({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const k = r / 4;
  return (
    <path
      transform={`translate(${x} ${y})`}
      d={`M0 ${-r} L${k} ${-k} L${r} 0 L${k} ${k} L0 ${r} L${-k} ${k} L${-r} 0 L${-k} ${-k} Z`}
      fill={fill}
    />
  );
}

/** Feuilles du brin : position sur la tige, côté, couleur alternée. */
const FERN_LEAVES = [
  [50.2, 50, -1],
  [50.4, 44, 1],
  [51, 37, -1],
  [51.8, 30, 1],
  [53, 23, -1],
  [55, 16, 1],
  [57.5, 9, -1],
] as const;

/** Écailles de vagues (seigaiha) : rangées décalées, dessinées de haut en bas. */
const SCALE_ROWS = [8, 16, 24, 32, 40, 48, 56, 64].flatMap((cy, row) =>
  Array.from({ length: 7 }, (_, i) => [-10 + (row % 2 === 0 ? 10 : 0) + i * 20, cy] as const),
);

function shapes(name: CoverMotifName) {
  switch (name) {
    case "couchant":
      return (
        <>
          <g transform="translate(50 34)" stroke={M2} strokeWidth="2.4" strokeLinecap="round">
            {rays(9, 21, 28, -80, 80)}
          </g>
          <path d="M33 34 A17 17 0 0 1 67 34 Z" fill={M} />
          <g strokeWidth="2.4" strokeLinecap="round">
            <line x1="8" y1="37" x2="92" y2="37" stroke={M2} />
            <line x1="36" y1="42" x2="64" y2="42" stroke={M} />
            <line x1="16" y1="42" x2="28" y2="42" stroke={M2} />
            <line x1="72" y1="42" x2="86" y2="42" stroke={M2} />
            <line x1="40" y1="47" x2="60" y2="47" stroke={M} />
            <line x1="24" y1="47" x2="33" y2="47" stroke={M2} />
            <line x1="67" y1="47" x2="78" y2="47" stroke={M2} />
            <line x1="44" y1="52" x2="56" y2="52" stroke={M} />
            <line x1="47" y1="57" x2="53" y2="57" stroke={M} />
          </g>
        </>
      );
    case "montagnes":
      return (
        <>
          <circle cx="76" cy="13" r="6" fill={M} />
          <path d="M0 58 L20 30 L32 42 L50 18 L66 38 L76 30 L100 58 Z" fill={M2} />
          <path d="M50 18 L57 27 L53 26 L50 29 L46 25 L43 27 Z" fill={M} />
          <path d="M0 58 L14 44 L26 52 L44 32 L62 52 L72 46 L100 58 Z" fill={M} />
          <path d="M44 32 L50 39 L46 37 L42 40 L39 37 Z" fill={BG} />
        </>
      );
    case "nuit":
      return (
        <>
          <path d="M44 6 A24 24 0 1 0 66 44 A19 19 0 1 1 44 6 Z" fill={M} />
          <Sparkle x={78} y={20} r={8} fill={M} />
          <Sparkle x={86} y={44} r={4} fill={M} />
          <Sparkle x={14} y={22} r={4} fill={M2} />
          <g fill={M2}>
            <circle cx="66" cy="8" r="1.4" />
            <circle cx="92" cy="28" r="1.2" />
            <circle cx="70" cy="52" r="1.3" />
            <circle cx="8" cy="44" r="1.2" />
          </g>
        </>
      );
    case "vagues":
      return (
        <>
          <defs>
            <clipPath id="cover-motif-vagues">
              <circle cx="50" cy="30" r="27" />
            </clipPath>
          </defs>
          <circle cx="50" cy="30" r="29" fill="none" stroke={M} strokeWidth="1.6" />
          <g clipPath="url(#cover-motif-vagues)">
            {SCALE_ROWS.map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} transform={`translate(${cx} ${cy})`}>
                <circle r="10" fill={BG} />
                <circle r="8.4" fill="none" stroke={M} strokeWidth="1.7" />
                <circle r="5" fill="none" stroke={M2} strokeWidth="1.7" />
                <circle r="1.8" fill={M} />
              </g>
            ))}
          </g>
        </>
      );
    case "arbre":
      return (
        <>
          <path d="M18 58 C34 50 66 50 82 58 Z" fill={M2} />
          <path
            d="M48 56 L48 36 L44 30 M48 40 L54 32"
            stroke={M2}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="50" cy="24" r="20" fill={M} />
          <g stroke={BG} strokeWidth="1.8" strokeLinecap="round" fill="none">
            <path d="M50 42 L50 10" />
            <path d="M50 34 L40 26 M50 34 L60 26 M50 26 L42 19 M50 26 L58 19 M50 18 L45 13 M50 18 L55 13" />
          </g>
        </>
      );
    case "envol":
      return (
        <>
          <circle cx="50" cy="38" r="18" fill={M2} />
          <g fill={M}>
            <Swallow x={46} y={22} scale={1.15} />
            <Swallow x={70} y={34} scale={0.75} />
            <Swallow x={24} y={40} scale={0.6} />
            <Swallow x={82} y={16} scale={0.5} />
          </g>
        </>
      );
    case "brin":
      return (
        <g transform="translate(50 30) scale(1.25 1.05) translate(-52 -30)">
          <path d="M50 58 C50 40 52 22 60 4" stroke={M} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {FERN_LEAVES.map(([x, y, side], i) => {
            const len = 18 - i * 1.8;
            return (
              <path
                key={i}
                transform={`translate(${x} ${y}) rotate(${side * 55})`}
                d={`M0 0 C${-len * 0.32} ${-len * 0.35} ${-len * 0.25} ${-len * 0.8} 0 ${-len} C${len * 0.25} ${-len * 0.8} ${len * 0.32} ${-len * 0.35} 0 0 Z`}
                fill={i % 2 ? M2 : M}
              />
            );
          })}
        </g>
      );
    case "plume":
      return (
        <>
          <path d="M78 4 C56 8 36 24 26 46 L30 48 C40 30 56 16 78 4 Z" fill={M2} />
          <path d="M78 4 C80 20 66 40 36 46 L32 44 C48 34 64 20 78 4 Z" fill={M} />
          <path d="M78 4 C60 18 42 34 22 56" stroke={BG} strokeWidth="1.6" fill="none" />
          <path d="M28 49 L20 58" stroke={M} strokeWidth="2.4" strokeLinecap="round" />
          <g stroke={BG} strokeWidth="1.4">
            <line x1="58" y1="22" x2="66" y2="26" />
            <line x1="48" y1="31" x2="56" y2="36" />
          </g>
        </>
      );
    case "fenetre":
      return (
        <>
          <path d="M30 58 L30 26 A20 20 0 0 1 70 26 L70 58 Z" fill={M} />
          <path d="M35 58 L35 27 A15 15 0 0 1 65 27 L65 58 Z" fill={M2} />
          <g fill={M}>
            <circle cx="56" cy="22" r="4.5" />
            <circle cx="44" cy="30" r="1.2" />
            <circle cx="58" cy="38" r="1.1" />
            <circle cx="42" cy="44" r="1.2" />
            <path d="M35 58 L35 50 C44 46 56 50 65 46 L65 58 Z" />
            <rect x="22" y="56" width="56" height="3" />
          </g>
        </>
      );
    case "eventail":
      return (
        <>
          <g transform="translate(50 56)">
            <g stroke={M2} strokeWidth="3" strokeLinecap="round">
              {rays(11, 22, 50, -90, 90)}
            </g>
            <path d="M-18 0 A18 18 0 0 1 18 0 Z" fill={M} />
            <path d="M-11 0 A11 11 0 0 1 11 0 Z" fill={BG} />
            <path d="M-6 0 A6 6 0 0 1 6 0 Z" fill={M} />
          </g>
          <rect x="4" y="56" width="92" height="3" fill={M} />
        </>
      );
    case "dunes":
      return (
        <>
          <circle cx="70" cy="14" r="8" fill={M} />
          <path d="M0 40 C16 30 30 30 46 38 C58 44 70 30 100 28 L100 60 L0 60 Z" fill={M2} />
          <path d="M0 50 C20 40 36 42 52 50 C64 56 80 44 100 42 L100 60 L0 60 Z" fill={M} />
          <g stroke={BG} strokeWidth="1.4" fill="none" strokeLinecap="round">
            <path d="M58 54 C68 50 80 47 94 46" />
            <path d="M8 54 C18 50 28 49 38 51" />
          </g>
        </>
      );
    case "phare":
      return (
        <>
          <g fill={M2}>
            <path d="M56 21 L96 14 L96 24 Z" />
            <path d="M44 21 L4 14 L4 24 Z" />
            <path d="M26 58 C30 50 40 48 50 49 C62 48 72 52 76 58 Z" />
          </g>
          <g fill={M}>
            <path d="M44 26 L46 50 L54 50 L56 26 Z" />
            <rect x="45" y="17" width="10" height="9" />
            <path d="M44 17 L50 11 L56 17 Z" />
          </g>
          <g fill={BG}>
            <path d="M44.6 33 L55.4 33 L55.1 37 L44.9 37 Z" />
            <path d="M45.2 42 L54.8 42 L54.5 46 L45.5 46 Z" />
            <rect x="47" y="19" width="6" height="5" />
          </g>
          <g stroke={M} strokeWidth="2" strokeLinecap="round">
            <line x1="6" y1="56" x2="18" y2="56" />
            <line x1="82" y1="56" x2="94" y2="56" />
          </g>
        </>
      );
  }
}
