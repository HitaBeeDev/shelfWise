import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { SERIES } from "./series.ts";

export async function seedSeries(prisma: PrismaClient, workIds: ReadonlyMap<string, string>) {
  // Clear the numbers first, so moving a work to another number can't clash with the
  // unique (series, position) on the way.
  const seriesWorkKeys = SERIES.flatMap((s) => s.works.map((w) => w.key));
  await prisma.work.updateMany({
    where: { openLibraryKey: { in: seriesWorkKeys } },
    data: { seriesId: null, seriesPosition: null, seriesReadingPosition: null, seriesCovers: [] },
  });
  let seriesWorks = 0;
  for (const s of SERIES) {
    const row = await prisma.series.upsert({
      where: { slug: s.slug },
      create: { slug: s.slug, name: s.name },
      update: { name: s.name },
      select: { id: true },
    });
    for (const w of s.works) {
      if (!workIds.has(w.key)) continue; // not in the catalog
      await prisma.work.update({
        where: { openLibraryKey: w.key },
        data: {
          seriesId: row.id,
          seriesPosition: w.position ?? null,
          seriesReadingPosition: w.reading ?? null,
          seriesCovers: w.covers ?? [],
        },
      });
      seriesWorks++;
    }
  }
  return seriesWorks;
}
