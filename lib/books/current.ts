/** Page saisie pour une lecture en cours : vide = pas de page, sinon entier de 0 à 99 999. */
export function parseCurrentPage(raw: string): { ok: true; page: number | null } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, page: null };
  const page = Number(text);
  if (!Number.isInteger(page) || page < 0 || page > 99999) {
    return { ok: false, error: "Indiquez un numéro de page entier." };
  }
  return { ok: true, page };
}

/** Avancement en pour cent (0 à 100), ou null si on ne connaît pas la page ou le total. */
export function progressPercent(page: number | null, total: number | null): number | null {
  if (page === null || !total) return null;
  return Math.min(100, Math.max(0, Math.round((page / total) * 100)));
}
