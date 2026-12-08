const PARTICLES = new Set([
  "von",
  "van",
  "der",
  "den",
  "de",
  "du",
  "la",
  "le",
  "di",
  "da",
  "del",
  "zu",
  "ten",
  "ter",
]);

/**
 * "Ursula K. Le Guin" → "Le Guin, Ursula K."; "Johann Wolfgang von Goethe" → "Goethe, Johann
 * Wolfgang von" (German shelves file under G). Capitalised particles stay with the surname.
 */
export function authorSortKey(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name.trim();
  let start = parts.length - 1;
  while (start > 1) {
    const before = parts[start - 1]!;
    if (!PARTICLES.has(before.toLowerCase()) || before === before.toLowerCase()) break;
    start--;
  }
  return `${parts.slice(start).join(" ")}, ${parts.slice(0, start).join(" ")}`;
}
