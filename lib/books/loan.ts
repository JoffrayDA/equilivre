/** Prêt saisi : nom obligatoire (200 caractères au plus), date facultative au format AAAA-MM-JJ. */
export function parseLoan(
  name: string,
  date: string,
): { ok: true; lent_to: string; lent_on: string | null } | { ok: false; error: string } {
  const lentTo = name.trim();
  if (!lentTo) return { ok: false, error: "Indiquez à qui le livre est prêté." };
  if (lentTo.length > 200) return { ok: false, error: "Le nom est trop long." };
  const day = date.trim();
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: "Date invalide." };
  return { ok: true, lent_to: lentTo, lent_on: day || null };
}
