import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import type { DemoReview } from "./reviews.ts";

export async function seedReviews(
  prisma: PrismaClient,
  reviews: readonly DemoReview[],
  userIds: string[],
  productIds: ReadonlyMap<string, string>,
) {
  const wanted = new Set(reviews.map((r) => `${userIds[r.customer]}|${productIds.get(r.isbn)}`));
  // Replace the demo customers' reviews this run no longer generates; nobody else's.
  const staleReviews = (
    await prisma.review.findMany({
      where: { userId: { in: userIds } },
      select: { id: true, userId: true, productId: true },
    })
  ).filter((review) => !wanted.has(`${review.userId}|${review.productId}`));
  await prisma.review.deleteMany({ where: { id: { in: staleReviews.map((r) => r.id) } } });
  for (const review of reviews) {
    const userId = userIds[review.customer]!;
    const productId = productIds.get(review.isbn);
    if (!productId) continue;
    const data = {
      rating: review.rating,
      body: review.body,
      verifiedPurchase: review.verifiedPurchase,
      createdAt: review.createdAt,
    };
    await prisma.review.upsert({
      where: { userId_productId: { userId, productId } },
      create: { ...data, userId, productId },
      update: data,
    });
  }
  // Product.ratingAvg / ratingCount from every review in the database.
  await prisma.$executeRaw`
    UPDATE products p
    SET rating_avg = coalesce(r.avg, 0), rating_count = coalesce(r.count, 0)
    FROM (SELECT id FROM products) ids
    LEFT JOIN (
      SELECT product_id, round(avg(rating)::numeric, 2) AS avg, count(*) AS count
      FROM reviews GROUP BY product_id
    ) r ON r.product_id = ids.id
    WHERE p.id = ids.id`;
  return staleReviews.length;
}
