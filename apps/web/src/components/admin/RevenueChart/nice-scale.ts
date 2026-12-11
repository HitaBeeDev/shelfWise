/** A clean axis: about four steps of 1, 2, 2.5 or 5 × 10ⁿ cents, ending at or above `max`. */
export function niceScale(maxCents: number): { top: number; ticks: number[] } {
  if (maxCents <= 0) return { top: 100_00, ticks: [0, 50_00, 100_00] };
  const rough = maxCents / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * magnitude).find((s) => s >= rough)!;
  const top = Math.ceil(maxCents / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
