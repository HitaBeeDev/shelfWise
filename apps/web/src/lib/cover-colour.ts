/** Full class names (not built strings), so Tailwind sees them at build time. */
const COVER_COLOURS = [
  "bg-cover-1",
  "bg-cover-2",
  "bg-cover-3",
  "bg-cover-4",
  "bg-cover-5",
  "bg-cover-6",
  "bg-cover-7",
  "bg-cover-8",
] as const;

/**
 * Same key (genre slug) → same bookcloth colour, so a shelf of fallback covers and the
 * genre tiles read as one system. Plain module: usable from Server and Client Components.
 */
export function coverColour(key: string): (typeof COVER_COLOURS)[number] {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COVER_COLOURS[hash % COVER_COLOURS.length] ?? COVER_COLOURS[0];
}
