import { getAuthor, getCatalogFacets } from "@/lib/server-api";

import { pickStarters, type WriterCard, writerCard } from "./writers";

/** How many of the writers with the most books in the shop the suggestions turn through. */
const POOL = 15;

/**
 * ★ The writers a new circle starts from, read on the server from the catalog's own
 * cached data: the authors with the most books in the shop (the catalog facets), each
 * with their real books, genres and portrait (the cached author pages). Turned daily,
 * writers with a portrait first. A fact about the catalog, never a personal pick; if the
 * catalog can't be reached the page says so rather than failing.
 */
export async function loadStarterWriters(count = 5): Promise<WriterCard[]> {
  const { authors } = await getCatalogFacets();
  const ranked = authors
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, POOL);
  const details = await Promise.all(ranked.map((a) => getAuthor(a.slug).catch(() => null)));
  const cards = details.flatMap((d) => (d && d.books.length > 0 ? [writerCard(d)] : []));
  const day = Math.floor(
    Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" })) / 86_400_000,
  );
  return pickStarters(cards, day, count);
}
