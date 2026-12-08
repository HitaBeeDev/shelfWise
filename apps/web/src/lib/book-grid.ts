/**
 * One place for every book grid's columns. Class names are written out in full so
 * Tailwind finds them.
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
