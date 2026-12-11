/** Keeps the tooltip inside the plot near either edge. */
export function tooltipPlacement(active: number, count: number) {
  const last = count - 1;
  const edge = active < 4 ? "start" : active > last - 4 ? "end" : "mid";
  const at = edge === "start" ? active : edge === "end" ? active + 1 : active + 0.5;
  return { edge, left: `${(at / count) * 100}%` } as const;
}
