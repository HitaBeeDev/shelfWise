import type { PrismaService } from "../../src/prisma/prisma.service.ts";
import type { FloorProbes } from "./probes.ts";

export interface FloorQuery {
  id: string;
  query: string;
  relevant: Record<string, number>;
}

/** The cosine distance of each labelled relevant book in its query's vector list. */
export async function relevantDistances(
  prisma: PrismaService,
  probes: FloorProbes,
  queries: FloorQuery[],
) {
  const editions = await prisma.$queryRaw<{ id: string; key: string }[]>`
    SELECT p.id::text, w.open_library_key AS key FROM products p JOIN works w ON w.id = p.work_id`;
  const workKeyOf = new Map(editions.map((e) => [e.id, e.key]));
  const distances: { id: string; query: string; work: string; distance: number }[] = [];
  const bestRelevant: number[] = [];
  for (const q of queries) {
    const hits = await probes.vectorHits(q.query);
    if (!hits) continue;
    const mine = hits.filter((h) => q.relevant[workKeyOf.get(h.id) ?? ""] !== undefined);
    for (const h of mine) {
      distances.push({
        id: q.id,
        query: q.query,
        work: workKeyOf.get(h.id)!,
        distance: h.distance,
      });
    }
    if (mine.length) bestRelevant.push(Math.min(...mine.map((h) => h.distance)));
  }
  return { distances, bestRelevant };
}

/** The distance of the nearest book for each nonsense query. */
export async function nonsenseDistances(probes: FloorProbes, nonsense: string[]) {
  const nearest: { query: string; nearest: number }[] = [];
  for (const q of nonsense) {
    const hits = await probes.vectorHits(q);
    if (hits?.length) nearest.push({ query: q, nearest: hits[0]!.distance });
  }
  return nearest;
}
