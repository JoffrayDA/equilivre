const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };

/** Chiffres romains simples (I à LXXXIX) → nombre, sinon null. */
export function romanToNumber(text: string): number | null {
  const s = text.toUpperCase();
  if (!/^(L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const value = ROMAN[s[i]];
    const next = ROMAN[s[i + 1]] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

function tomeNumber(text: string): number | null {
  if (/^\d{1,4}$/.test(text)) {
    const n = Number(text);
    return n > 0 ? n : null;
  }
  return romanToNumber(text);
}

/**
 * Devine la série et le tome d'après le titre :
 * « Harry Potter, tome 2 », « Dune (Tome 3) », « Les Misérables I », « Fondation - T.4 ».
 */
export function guessSeries(title: string): { series: string; index: number } | null {
  const t = title.trim();
  const named = t.match(/^(.+?)[\s,.:;(–—-]*\b(?:tome|t\.|vol\.?|volume|livre|partie)\s*([0-9]{1,4}|[IVXL]{1,7})\b\)?\s*(?:[:.,–—-].*)?$/i);
  // Chiffre romain seul en fin de titre (« Les Misérables I ») : jusqu'à X, pour épargner « Louis XIV ».
  const trailing = t.match(/^(.+?\S)\s+([IVX]{1,4})$/);
  const match = named ?? trailing;
  if (!match) return null;
  const series = match[1].replace(/[\s,.:;(–—-]+$/, "").trim();
  const index = tomeNumber(match[2]);
  if (!series || index === null || (!named && index > 10)) return null;
  return { series, index };
}

/** « tome 2 », « tome 2,5 ». */
export function tomeLabel(index: number): string {
  return `tome ${index.toLocaleString("fr-FR")}`;
}
