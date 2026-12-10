import type { PrismaService } from "../../src/prisma/prisma.service.ts";

/** Edition id → Open Library work key, and every edition as the hard filters see it. */
export async function loadCatalog(prisma: PrismaService) {
  const editions = await prisma.$queryRaw<{ id: string; key: string }[]>`
    SELECT p.id::text, w.open_library_key AS key FROM products p JOIN works w ON w.id = p.work_id`;
  const filterable = await prisma.product.findMany({
    select: {
      id: true,
      isActive: true,
      stock: true,
      priceCents: true,
      pages: true,
      language: true,
      publishedYear: true,
      format: true,
      workId: true,
      genre: { select: { slug: true, parent: { select: { slug: true } } } },
      authors: { select: { authorId: true } },
    },
  });
  const bookOf = new Map(
    filterable.map((row) => [
      row.id,
      {
        ...row,
        genreSlugs: [row.genre.slug, ...(row.genre.parent ? [row.genre.parent.slug] : [])],
        authorIds: row.authors.map((a) => a.authorId),
      },
    ]),
  );
  return { workKeyOf: new Map(editions.map((e) => [e.id, e.key])), bookOf };
}

export type EvalCatalog = Awaited<ReturnType<typeof loadCatalog>>;
