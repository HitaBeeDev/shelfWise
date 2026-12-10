import { join } from "node:path";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { postgresAdapter } from "../src/prisma/adapter.ts";
import { buildDemoData } from "./seed/demo-data.ts";
import { setDemoPasswords } from "./seed/demo-passwords.ts";
import { seedEmbeddings } from "./seed/embeddings.ts";
import { loadBooks } from "./seed/load-books.ts";
import { buildReviews } from "./seed/reviews.ts";
import { removeStaleAuthors, seedAuthors } from "./seed/seed-authors.ts";
import { seedCollections } from "./seed/seed-collections.ts";
import { seedEditions } from "./seed/seed-editions.ts";
import { seedGenres } from "./seed/seed-genres.ts";
import { seedOrders } from "./seed/seed-orders.ts";
import { seedReviews } from "./seed/seed-reviews.ts";
import { seedSeries } from "./seed/seed-series.ts";
import { seedUsers } from "./seed/seed-users.ts";
import { seedWorks } from "./seed/seed-works.ts";
import { SERIES } from "./seed/series.ts";

try {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env"));
} catch {
  // No .env: DATABASE_URL comes from the environment.
}

async function seed(prisma: PrismaClient) {
  const books = loadBooks().sort((a, b) => a.isbn.localeCompare(b.isbn));
  const genreIds = await seedGenres(prisma);
  const { authorIds, sortedPeople } = await seedAuthors(prisma, books);
  const workIds = await seedWorks(prisma, books);
  const seriesWorks = await seedSeries(prisma, workIds);
  await seedEditions(prisma, books, { authorIds, workIds, genreIds });
  const staleAuthors = await removeStaleAuthors(prisma, sortedPeople);

  // SEED_SKIP_EMBEDDINGS=1 for a quick catalog-only seed (semantic search then has gaps).
  const embeddings =
    process.env.SEED_SKIP_EMBEDDINGS === "1" ? "skipped" : await seedEmbeddings(prisma);

  const today = new Date();
  const { customers, orders } = buildDemoData(books, today);
  const { userIds, staleCustomers } = await seedUsers(prisma, customers, today);
  const demoAccounts = await setDemoPasswords(prisma);
  const productIds = new Map(
    (await prisma.product.findMany({ select: { id: true, isbn: true } })).map((p) => [
      p.isbn,
      p.id,
    ]),
  );
  const staleOrdersRemoved = await seedOrders(prisma, orders, userIds, productIds);
  const reviews = buildReviews(books, orders, customers.length, today);
  const staleReviewsRemoved = await seedReviews(prisma, reviews, userIds, productIds);
  const collections = await seedCollections(prisma, productIds);

  return {
    genres: genreIds.size,
    collections,
    authors: sortedPeople.length,
    works: workIds.size,
    series: SERIES.length,
    seriesWorks,
    products: books.length,
    users: customers.length + 1,
    orders: orders.length,
    staleOrdersRemoved,
    reviews: reviews.length,
    demoAccounts,
    staleCustomersRemoved: staleCustomers.count,
    embeddings,
    staleReviewsRemoved,
    staleAuthorsRemoved: staleAuthors.count,
  };
}

const prisma = new PrismaClient({
  adapter: postgresAdapter(process.env.DATABASE_URL),
});
try {
  const started = Date.now();
  console.log("Seeded:", await seed(prisma), `in ${((Date.now() - started) / 1000).toFixed(1)}s`);
} finally {
  await prisma.$disconnect();
}
