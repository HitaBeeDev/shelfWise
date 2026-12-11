const KEY_TARGETS = ["ArrowRight", "ArrowLeft", "Home", "End"] as const;

/** Arrow keys wrap around; anything else leaves the selection alone. */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  if (!KEY_TARGETS.some((target) => target === key)) return null;
  const last = count - 1;
  if (key === "Home") return 0;
  if (key === "End") return last;
  if (key === "ArrowRight") return index === last ? 0 : index + 1;
  return index === 0 ? last : index - 1;
}
