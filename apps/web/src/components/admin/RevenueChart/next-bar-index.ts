/** Arrow keys step one day (no wrap); Home and End jump to the ends. */
export function nextBarIndex(key: string, from: number, last: number): number | null {
  if (key === "ArrowRight") return Math.min(last, from + 1);
  if (key === "ArrowLeft") return Math.max(0, from - 1);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}
