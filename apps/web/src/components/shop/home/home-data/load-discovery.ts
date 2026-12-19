import { getCollections } from "@/lib/server-api/get-collections";
import { rotationDay } from "@/lib/server-api/rotation-day";

import { covered } from "./covered";
import { Pick } from "./home-data.types";

/**
 * Booksellers' picks, never presented as personal recommendations. Turns daily (Berlin)
 * and reads the home page's cached `collections.list`, so no extra request.
 */
export async function loadDiscovery(limit = 6): Promise<Pick[]> {
  const { items } = await getCollections();
  const seen = new Set<string>();
  const all = items
    .flatMap((c) => c.books)
    .filter(
      (e): e is Pick =>
        !!e.note &&
        e.book.stock > 0 &&
        covered(e.book) &&
        !seen.has(e.book.workId) &&
        !!seen.add(e.book.workId),
    );
  if (all.length === 0) return [];
  const day = await rotationDay();
  const start = day % all.length;
  const turned = [...all.slice(start), ...all.slice(0, start)];
  // One per genre first, then the rest, so the six aren't all thrillers.
  const genres = new Set<string>();
  const varied = turned.filter(
    (p) => !genres.has(p.book.genre.slug) && !!genres.add(p.book.genre.slug),
  );
  return [...varied, ...turned.filter((p) => !varied.includes(p))].slice(0, limit);
}
