/** Nombre de palettes de couvertures définies dans styles/tokens.css (--cover-N-*). */
export const COVER_PALETTE_COUNT = 9;

export const COVER_MOTIFS = [
  "couchant",
  "montagnes",
  "nuit",
  "vagues",
  "arbre",
  "envol",
  "brin",
  "plume",
  "fenetre",
  "eventail",
  "dunes",
  "phare",
] as const;

export type CoverMotif = (typeof COVER_MOTIFS)[number];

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

/** Motif, tiré avec une autre graine pour varier indépendamment de la couleur. */
export function coverMotif(title: string): CoverMotif {
  const index = hashString(normalizeTitle(title), 0x9e3779b9) % COVER_MOTIFS.length;
  return COVER_MOTIFS[index];
}
