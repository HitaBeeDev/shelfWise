import type { PrismaService } from "../../src/prisma/prisma.service.ts";

/** Every cached route, with the heaviest book detail page the catalog has. */
export async function cachedRoutes(prisma: PrismaService) {
  /** A book with similar books and other editions: the heaviest detail page. */
  const [book] = await prisma.$queryRaw<{ slug: string }[]>`
    SELECT p.slug FROM products p
    WHERE p.is_active AND (SELECT count(*) FROM products o WHERE o.work_id = p.work_id) > 1
    ORDER BY p.slug LIMIT 1`;
  const slug =
    book?.slug ?? (await prisma.product.findFirstOrThrow({ select: { slug: true } })).slug;
  const [genre] = await prisma.$queryRaw<{ slug: string }[]>`
    SELECT slug FROM genres WHERE parent_id IS NULL ORDER BY slug LIMIT 1`;

  return [
    ["GET /genres", "/genres"],
    ["GET /books", "/books"],
    [
      "GET /books (genre, price, sort)",
      `/books?genre=${genre?.slug}&priceMaxCents=2000&sort=price_asc`,
    ],
    ["GET /books/:slug", `/books/${slug}`],
    ["GET /books/:slug/similar", `/books/${slug}/similar`],
  ] as const;
}
