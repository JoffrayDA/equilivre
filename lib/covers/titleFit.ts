import { hyphenateFr } from "./hyphenateFr";

/**
 * Choisit la taille du titre d'une couverture dessinée et prépare son texte,
 * pour qu'aucun mot ne soit jamais coupé sans tiret :
 *   1. taille normale, mots entiers
 *   2. taille réduite, mots entiers
 *   3. taille réduite, césure française (tiret visible)
 *   4. très petite taille, mots entiers, puis avec césure
 * Si le titre dépasse quand même le nombre de lignes, il est coupé après un mot
 * entier et suivi de « … ».
 *
 * La largeur du texte est calculée lettre par lettre (EB Garamond semi-gras).
 * Les dimensions ci-dessous doivent rester alignées sur styles/tokens.css
 * (vérifié par titleFit.test.ts).
 */

export type TitleSize = "normal" | "small" | "xsmall";

export type FittedTitle = {
  size: TitleSize;
  /** Texte à afficher ; contient des césures conditionnelles (U+00AD) si besoin. */
  text: string;
  truncated: boolean;
};

const SOFT_HYPHEN = "­";

export const COVER_LAYOUT = {
  coverHeightPx: 136, // --cover-height: 8.5rem
  coverRatio: 0.7, // --cover-ratio-default
  paddingLeftPx: 14, // .generated padding-left 0.875rem
  paddingRightPx: 8, // .generated padding-right 0.5rem
  bookmarkReservePx: 15, // .title[data-bookmark] padding-right 0.9375rem
};

export const AUTHOR_SIZES = {
  normal: 14, // --cover-author-size: 0.875rem
  small: 12, // --cover-author-size-small: 0.75rem
  xsmall: 11, // --cover-author-size-xsmall: 0.6875rem
} as const;

export type AuthorSize = keyof typeof AUTHOR_SIZES;

export const TITLE_SIZES: Record<TitleSize, { px: number; maxLines: number }> = {
  normal: { px: 15, maxLines: 4 }, // --cover-title-size: 0.9375rem
  small: { px: 12.5, maxLines: 5 }, // --cover-title-size-small: 0.78125rem
  xsmall: { px: 11, maxLines: 6 }, // --cover-title-size-xsmall: 0.6875rem
};

/** Marge de sécurité pour les écarts de rendu (crénage, arrondis). */
const SAFETY = 0.985;

/**
 * Largeurs mesurées d'EB Garamond semi-gras (600), en centièmes d'em,
 * via canvas.measureText dans le navigateur. Les lettres accentuées
 * prennent la largeur de leur lettre de base.
 */
const GLYPH_WIDTHS: Record<string, number> = {
  a: 43, b: 53, c: 41, d: 54, e: 41, f: 35, g: 48, h: 55, i: 28, j: 25, k: 52, l: 27, m: 80,
  n: 55, o: 50, p: 54, q: 53, r: 39, s: 35, t: 36, u: 54, v: 47, w: 73, x: 48, y: 47, z: 42,
  A: 71, B: 61, C: 71, D: 76, E: 57, F: 54, G: 72, H: 80, I: 36, J: 36, K: 74, L: 59, M: 91,
  N: 80, O: 76, P: 59, Q: 76, R: 74, S: 48, T: 69, U: 74, V: 70, W: 99, X: 74, Y: 63, Z: 60,
  "œ": 76, "æ": 60, "Œ": 97, "Æ": 90,
  " ": 23, ".": 24, ",": 24, ";": 24, ":": 27, "!": 28, "?": 39, "'": 23, "’": 24,
  "-": 30, "–": 61, "—": 96, "(": 31, ")": 31, "«": 59, "»": 59, "…": 73, "&": 79, "/": 40,
};
const DIGIT_WIDTH = 51;
const DEFAULT_WIDTH = 55;

function charEm(c: string): number {
  const known = GLYPH_WIDTHS[c] ?? GLYPH_WIDTHS[c.normalize("NFD")[0]];
  if (known !== undefined) return known / 100;
  if (/\d/.test(c)) return DIGIT_WIDTH / 100;
  return DEFAULT_WIDTH / 100;
}

export function textWidthPx(text: string, px: number): number {
  let em = 0;
  for (const c of text) em += charEm(c);
  return em * px;
}

function availableWidthPx(withBookmark: boolean): number {
  const { coverHeightPx, coverRatio, paddingLeftPx, paddingRightPx, bookmarkReservePx } = COVER_LAYOUT;
  const inner = coverHeightPx * coverRatio - paddingLeftPx - paddingRightPx;
  return (inner - (withBookmark ? bookmarkReservePx : 0)) * SAFETY;
}

/** Syllabes d'un mot, en évitant les coupures qui laissent 1 lettre avant ou moins de 3 après. */
export function syllables(word: string): string[] {
  const parts = hyphenateFr(word);
  const merged: string[] = [];
  for (const part of parts) {
    if (merged.length === 0) merged.push(part);
    else if (merged.join("").length < 2) merged[merged.length - 1] += part;
    else merged.push(part);
  }
  while (merged.length > 1 && merged[merged.length - 1].length < 3) {
    const last = merged.pop()!;
    merged[merged.length - 1] += last;
  }
  return merged;
}

type Layout = { lines: string[]; overflow: boolean };

/**
 * Simule le retour à la ligne du navigateur. Un mot « hyphenable » qui ne tient
 * pas en fin de ligne est coupé à une syllabe, avec un tiret.
 * overflow = un morceau ne tient pas en largeur, même seul sur sa ligne.
 */
function layout(words: string[], px: number, width: number, hyphenate: boolean): Layout {
  const lines: string[] = [];
  let line = "";
  let overflow = false;
  const fits = (s: string) => textWidthPx(s, px) <= width;

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (!hyphenate || fits(word)) {
      if (line) lines.push(line);
      line = word;
      if (!fits(word)) overflow = true;
      continue;
    }
    // Césure : remplir la ligne syllabe par syllabe.
    let rest = syllables(word);
    while (rest.length > 0) {
      const prefix = line ? `${line} ` : "";
      let take = 0;
      for (let k = rest.length - 1; k >= 1; k--) {
        if (fits(`${prefix}${rest.slice(0, k).join("")}-`)) {
          take = k;
          break;
        }
      }
      if (take === 0) {
        if (line) {
          lines.push(line);
          line = "";
          continue;
        }
        // Une seule syllabe trop large : on la pose quand même (débordera).
        take = 1;
        if (rest.length > 1 ? !fits(`${rest[0]}-`) : !fits(rest[0])) overflow = true;
      }
      if (take === rest.length) {
        line = `${prefix}${rest.join("")}`;
        rest = [];
      } else {
        lines.push(`${prefix}${rest.slice(0, take).join("")}-`);
        line = "";
        rest = rest.slice(take);
      }
    }
  }
  if (line) lines.push(line);
  return { lines, overflow };
}

function needsHyphenation(word: string, px: number, width: number): boolean {
  return textWidthPx(word, px) > width;
}

function withSoftHyphens(words: string[], px: number, width: number): string {
  return words
    .map((w) => (needsHyphenation(w, px, width) ? syllables(w).join(SOFT_HYPHEN) : w))
    .join(" ");
}

/** Garde les mots entiers qui tiennent dans maxLines, puis ajoute « … ». */
function truncate(words: string[], px: number, width: number, maxLines: number): string {
  for (let n = words.length - 1; n >= 1; n--) {
    const kept = [...words.slice(0, n)];
    kept[kept.length - 1] = `${kept[kept.length - 1].replace(/[\s,;:.–—-]+$/, "")}…`;
    const result = layout(kept, px, width, true);
    if (result.lines.length <= maxLines && !result.overflow) {
      return withSoftHyphens(kept, px, width);
    }
  }
  return `${words[0]}…`;
}

export function fitTitle(title: string, withBookmark = false): FittedTitle {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { size: "normal", text: "", truncated: false };

  const width = availableWidthPx(withBookmark);
  const attempts: Array<[TitleSize, boolean]> = [
    ["normal", false],
    ["small", false],
    ["small", true],
    ["xsmall", false],
    ["xsmall", true],
  ];

  for (const [size, hyphenate] of attempts) {
    const { px, maxLines } = TITLE_SIZES[size];
    const result = layout(words, px, width, hyphenate);
    if (!result.overflow && result.lines.length <= maxLines) {
      return {
        size,
        text: hyphenate ? withSoftHyphens(words, px, width) : words.join(" "),
        truncated: false,
      };
    }
  }

  const { px, maxLines } = TITLE_SIZES.xsmall;
  return { size: "xsmall", text: truncate(words, px, width, maxLines), truncated: true };
}

/**
 * Auteur abrégé sur une ligne : police réduite s'il est trop large, puis nom seul
 * (sans initiales). En dernier recours, il passe à la ligne entre deux mots
 * (wrap), jamais au milieu d'un mot.
 */
export function fitAuthor(short: string): { size: AuthorSize; text: string; wrap: boolean } {
  const width = availableWidthPx(false);
  const sizes: AuthorSize[] = ["normal", "small", "xsmall"];
  for (const size of sizes) {
    if (textWidthPx(short, AUTHOR_SIZES[size]) <= width) return { size, text: short, wrap: false };
  }
  const nameOnly = short.replace(/^(?:[\p{Lu}][.\-\p{Lu}]*\.\s+)+/u, "");
  if (nameOnly !== short && textWidthPx(nameOnly, AUTHOR_SIZES.xsmall) <= width) {
    return { size: "xsmall", text: nameOnly, wrap: false };
  }
  return { size: "xsmall", text: nameOnly || short, wrap: true };
}
