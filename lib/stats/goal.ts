export type GoalProgress = {
  done: number;
  target: number;
  /** 0 à 100. */
  percent: number;
  remaining: number;
  /** Année en cours seulement : livres prévus au 31 décembre au rythme actuel. */
  projected: number | null;
};

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((date.getTime() - start) / 86_400_000) + 1;
}

function daysInYear(year: number): number {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
}

/** Avancement vers l'objectif de l'année ; la projection n'a de sens que pour l'année en cours. */
export function goalProgress(done: number, target: number, year: number, today: Date): GoalProgress {
  const percent = Math.min(100, Math.round((done / target) * 100));
  const current = today.getUTCFullYear() === year;
  const day = dayOfYear(today);
  // Trop tôt dans l'année (moins de 2 semaines), la projection ne veut rien dire.
  const projected = current && day >= 14 ? Math.round((done / day) * daysInYear(year)) : null;
  return { done, target, percent, remaining: Math.max(0, target - done), projected };
}

/** Objectif saisi : vide = pas d'objectif, sinon entier de 1 à 1000. */
export function parseGoal(raw: string): { ok: true; target: number | null } | { ok: false } {
  const text = raw.trim();
  if (!text) return { ok: true, target: null };
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? { ok: true, target: n } : { ok: false };
}
