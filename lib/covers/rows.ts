/** Découpe une liste en rangées (une rangée = une étagère). */
export function toRows<T>(items: readonly T[], perRow: number): T[][] {
  if (perRow < 1) throw new Error("perRow doit être ≥ 1");
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += perRow) {
    rows.push(items.slice(i, i + perRow));
  }
  return rows;
}
