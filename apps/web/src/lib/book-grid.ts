/**
 * ★ The one book grid (CHECKLIST §3.6): 2 columns on phones, then 3, 4 and 5. Every page
 * that lays out book cards uses it, so a change of columns happens in one place.
 * `panel`: inside the account's narrower content column (one column fewer at the top).
 * `roomy`: more space between rows, for cards with a note or controls under them.
 * The class names are written out in full here, so Tailwind finds them.
 */
const COLUMNS = {
  page: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
  panel: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4",
} as const;

export function bookGrid({
  columns = "page",
  roomy = false,
}: { columns?: keyof typeof COLUMNS; roomy?: boolean } = {}): string {
  return `grid gap-x-3 ${roomy ? "gap-y-8" : "gap-y-6"} ${COLUMNS[columns]}`;
}
