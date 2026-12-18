const UNITS = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize",
];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function below100(n: number): string {
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) {
    const ten = TENS[Math.floor(n / 10)];
    const unit = n % 10;
    if (unit === 0) return ten;
    return unit === 1 ? `${ten} et un` : `${ten}-${UNITS[unit]}`;
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${below100(n - 60)}`;
  if (n === 80) return "quatre-vingts";
  return `quatre-vingt-${below100(n - 80)}`;
}

/**
 * Nombre en toutes lettres (orthographe traditionnelle), de 0 à 999.
 * Au-delà, renvoie les chiffres.
 */
export function numberToFrenchWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) return n.toLocaleString("fr-FR");
  if (n < 100) return below100(n);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = hundreds === 1 ? "cent" : `${UNITS[hundreds]} cent${rest === 0 ? "s" : ""}`;
  return rest === 0 ? head : `${head} ${below100(rest)}`;
}

/** « un livre », « six livres », « aucun livre ». */
export function bookCountLabel(n: number): string {
  if (n === 0) return "aucun livre";
  return `${numberToFrenchWords(n)} ${n === 1 ? "livre" : "livres"}`;
}
