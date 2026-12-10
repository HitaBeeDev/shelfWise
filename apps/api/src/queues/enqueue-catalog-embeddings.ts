import type { PrismaService } from "../prisma/prisma.service.js";

export async function enqueueCatalogEmbeddings(
  products: PrismaService["product"],
  pageSize: number,
  queueStale: (ids: string[]) => Promise<string[]>,
): Promise<{ books: number; queued: number }> {
  let books = 0;
  let queued = 0;
  let after: string | undefined;
  for (;;) {
    const page = await products.findMany({
      where: after ? { id: { gt: after } } : {},
      select: { id: true },
      orderBy: { id: "asc" },
      take: pageSize,
    });
    if (page.length === 0) break;
    books += page.length;
    queued += (await queueStale(page.map((p) => p.id))).length;
    after = page.at(-1)!.id;
  }
  return { books, queued };
}
