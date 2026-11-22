/*
 * How an author is filed on a shelf (CHECKLIST 25.4 "author name" sort): surname first.
 * Shared by the API's catalog sort and the mock API.
 */

/** Name particles; capitalised ones stay with the surname ("Le Guin"), see below. */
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
 * Wolfgang von" (German shelves file under G). A capitalised particle stays with the surname
 * ("Le Guin"); a lowercase one doesn't. One-word names ("Homer") stay as they are.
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
