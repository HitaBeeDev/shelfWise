import { getAuthor, getCatalogFacets } from "@/lib/server-api";

import { pickStarters, type WriterCard, writerCard } from "./writers";

const POOL = 15;

/**
 * A fact about the catalog (most books in the shop), never a personal pick. Read from
 * cached data on the server.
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
