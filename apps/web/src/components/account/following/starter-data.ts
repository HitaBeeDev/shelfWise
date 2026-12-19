import { getAuthor } from "@/lib/server-api/get-author";
import { getCatalogFacets } from "@/lib/server-api/get-catalog-facets";
import { rotationDay } from "@/lib/server-api/rotation-day";

import { pickStarters } from "./data/pick-starters";
import type { WriterCard } from "./data/writer.types";
import { writerCard } from "./data/writer-card";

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
  return pickStarters(cards, await rotationDay(), count);
}
