export type YearGroup<T> = {
  /** Année, ou null pour « Date inconnue ». */
  year: number | null;
  items: T[];
};

/**
 * Regroupe des lectures par année de fin : de la plus récente à la plus ancienne,
 * « Date inconnue » en dernier. L'ordre des lectures dans une année est conservé.
 */
export function groupByYear<T extends { finished_year: number | null }>(items: readonly T[]): YearGroup<T>[] {
  const groups = new Map<number | null, T[]>();
  for (const item of items) {
    const list = groups.get(item.finished_year) ?? [];
    list.push(item);
    groups.set(item.finished_year, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([year, list]) => ({ year, items: list }));
}
