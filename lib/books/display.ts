const DATE_FR = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return DATE_FR.format(new Date(Date.UTC(y, m - 1, d))).replace(/^1 /, "1er ");
}

/** « Commencé le 3 décembre 2026 ». */
export function startedLabel(startedOn: string): string {
  return `Commencé le ${formatDay(startedOn)}`;
}

/** « Lu le 12 mars 2025 », « Lu en 2025 » ou « Date de lecture inconnue ». */
export function finishedLabel(reading: { finished_on: string | null; finished_year: number | null }): string {
  if (reading.finished_on) {
    return `Lu le ${formatDay(reading.finished_on)}`;
  }
  if (reading.finished_year) return `Lu en ${reading.finished_year}`;
  return "Date de lecture inconnue";
}

/** « Prêté à Paul le 3 mars 2026 » ou « Prêté à Paul ». */
export function loanLabel(lentTo: string, lentOn: string | null): string {
  return lentOn ? `Prêté à ${lentTo} le ${formatDay(lentOn)}` : `Prêté à ${lentTo}`;
}
