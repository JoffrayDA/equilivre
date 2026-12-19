/** ISBN saisi (avec ou sans tirets/espaces, 10 ou 13 chiffres) → ISBN-13, ou null s'il est invalide. */
export function normalizeIsbn(input: string | null | undefined): string | null {
  const raw = (input ?? "").replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{13}$/.test(raw)) return isValidIsbn13(raw) ? raw : null;
  if (/^\d{9}[\dX]$/.test(raw)) return isValidIsbn10(raw) ? isbn10to13(raw) : null;
  return null;
}

function isValidIsbn13(isbn: string): boolean {
  if (!isbn.startsWith("978") && !isbn.startsWith("979")) return false;
  const sum = [...isbn].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return sum % 10 === 0;
}

function isValidIsbn10(isbn: string): boolean {
  const sum = [...isbn].reduce((acc, c, i) => acc + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

function isbn10to13(isbn10: string): string {
  const base = `978${isbn10.slice(0, 9)}`;
  const sum = [...base].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${base}${(10 - (sum % 10)) % 10}`;
}
