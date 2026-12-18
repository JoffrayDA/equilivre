const DATE_FR = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** « Lu le 12 mars 2025 », « Lu en 2025 » ou « Date de lecture inconnue ». */
export function finishedLabel(reading: { finished_on: string | null; finished_year: number | null }): string {
  if (reading.finished_on) {
    const [y, m, d] = reading.finished_on.split("-").map(Number);
    const date = DATE_FR.format(new Date(Date.UTC(y, m - 1, d))).replace(/^1 /, "1er ");
    return `Lu le ${date}`;
  }
  if (reading.finished_year) return `Lu en ${reading.finished_year}`;
  return "Date de lecture inconnue";
}
