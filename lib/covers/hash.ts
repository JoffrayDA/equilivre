import type { Genre } from "@/lib/supabase/database.types";
import { COVER_MOTIFS, MOTIFS, isCoverMotif, type CoverMotif, type MotifFamily } from "./motifs";

export { COVER_MOTIFS, type CoverMotif };

/** Nombre de palettes de couvertures définies dans styles/tokens.css (--cover-N-*). */
export const COVER_PALETTE_COUNT = 9;

/** Hash FNV-1a 32 bits : rapide, stable entre navigateur et serveur. */
export function hashString(input: string, seed = 0x811c9dc5): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function normalizeTitle(title: string): string {
  return title.trim().toLocaleLowerCase("fr");
}

/** Palette (1…COVER_PALETTE_COUNT), toujours la même pour un titre donné. */
export function coverPalette(title: string): number {
  return (hashString(normalizeTitle(title)) % COVER_PALETTE_COUNT) + 1;
}

/** Genre du livre → famille de gravures. */
const GENRE_FAMILY: Record<Genre, MotifFamily | null> = {
  roman: "roman",
  policier: "policier",
  "science-fiction": "science-fiction",
  fantasy: "fantasy",
  classique: "classique",
  historique: "historique",
  biographie: "biographie",
  essai: "essai",
  poesie: "poesie",
  theatre: "theatre",
  bd: "bd",
  jeunesse: "jeunesse",
  "developpement-personnel": "essai",
  autre: null,
};

/** Mots du titre, sans accents ni ponctuation. */
function titleWords(title: string): string[] {
  return normalizeTitle(title)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/œ/g, "oe")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
}

/** Un mot du titre appelle-t-il ce mot-clé ? (« etoiles » → « etoile », « montagnes » → « montagne ») */
function matches(word: string, keyword: string): boolean {
  return word === keyword || (keyword.length >= 4 && word.startsWith(keyword) && word.length - keyword.length <= 2);
}

/** Un élément de la liste, toujours le même pour un titre donné. */
function pick<T>(list: readonly T[], title: string): T {
  return list[hashString(normalizeTitle(title), 0x9e3779b9) % list.length];
}

/**
 * Gravure d'une couverture dessinée :
 *   1. celle choisie à la main, si elle existe encore ;
 *   2. sinon une gravure appelée par un mot du titre (« La Nuit des temps » → lune et étoiles) ;
 *   3. sinon une gravure de la famille du genre ;
 *   4. sinon n'importe laquelle. Toujours la même pour un même livre.
 */
export function coverMotif(title: string, genre?: string | null, chosen?: string | null): CoverMotif {
  if (isCoverMotif(chosen)) return chosen;

  const words = titleWords(title);
  const scored = COVER_MOTIFS.map((m) => ({ m, score: titleScore(m, words) })).filter((x) => x.score > 0);
  if (scored.length > 0) {
    const best = Math.max(...scored.map((x) => x.score));
    return pick(
      scored.filter((x) => x.score === best).map((x) => x.m),
      title,
    );
  }

  const family = genre ? GENRE_FAMILY[genre as Genre] : null;
  const byGenre = family ? COVER_MOTIFS.filter((m) => MOTIFS[m].families.includes(family)) : [];
  return pick(byGenre.length > 0 ? byGenre : COVER_MOTIFS, title);
}

/** Nombre de gravures qui partagent chaque mot-clé : un mot rare désigne mieux sa gravure. */
const KEYWORD_SHARE = new Map<string, number>();
for (const m of COVER_MOTIFS) {
  for (const k of MOTIFS[m].keywords) KEYWORD_SHARE.set(k, (KEYWORD_SHARE.get(k) ?? 0) + 1);
}

/** Score d'une gravure pour ce titre : mots rares d'abord, bonus pour son sujet principal (1er mot-clé). */
function titleScore(motif: CoverMotif, words: readonly string[]): number {
  return MOTIFS[motif].keywords.reduce((score, k, i) => {
    if (!words.some((w) => matches(w, k))) return score;
    return score + 1 / KEYWORD_SHARE.get(k)! + (i === 0 ? 0.5 : 0);
  }, 0);
}
