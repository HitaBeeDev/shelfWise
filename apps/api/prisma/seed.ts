/**
 * Seeds the database from the normalized catalog (CHECKLIST 8.2).
 *
 *   pnpm fetch:sources && pnpm normalize      # once, from the repo root
 *   pnpm --filter @shelfwise/api db:seed      # prisma db seed → this file
 *
 * Order: genres → authors → works → series (hand-checked) → editions (with their authors and Open Library
 * cover ids) → book embeddings (computed locally, prisma/seed/embeddings.ts) → users (1 admin, 50 customers) → demo orders → demo reviews (and each
 * product's rating average and count) → demo collections (created once).
 *
 * Idempotent: every row is upserted by its natural key (genre/author/product slug or
 * Open Library key, ISBN, email, order number), so running it again changes nothing
 * and creates no duplicates. Demo customers and orders come from Faker with a fixed
 * seed (prisma/seed/demo-data.ts).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { hash, verify } from "@node-rs/argon2";
import { type BookSeed, bookSeedSchema, DEMO_ACCOUNTS } from "@shelfwise/shared";

import { Prisma, PrismaClient } from "../src/generated/prisma/client.ts";
import { authorNamesFrom } from "../src/modules/products/author-names.ts";
import { editionDetailsData } from "../src/modules/products/edition-details.ts";
import { postgresAdapter } from "../src/prisma/adapter.ts";
import { COLLECTIONS } from "./seed/collections.ts";
import { demoAccountsEnabled } from "./seed/demo-accounts.ts";
import { buildDemoData, DEMO_ORDER_NUMBER } from "./seed/demo-data.ts";
import { seedEmbeddings } from "./seed/embeddings.ts";
import { GENRES } from "./seed/genres.ts";
import { buildReviews } from "./seed/reviews.ts";
import { SERIES } from "./seed/series.ts";
import { slugify, uniqueSlugs } from "./seed/slugs.ts";

const BOOKS_FILE = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "data",
  "raw",
  "normalized",
  "books.json",
);

try {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env"));
} catch {
  // No .env: DATABASE_URL comes from the environment.
}

function loadBooks(): BookSeed[] {
  if (!existsSync(BOOKS_FILE)) {
    throw new Error(
      `${BOOKS_FILE} not found. From the repo root, run pnpm fetch:sources and pnpm normalize first.`,
    );
  }
  const raw = JSON.parse(readFileSync(BOOKS_FILE, "utf8")) as unknown[];
  // The normalizer already validated them; this catches a stale or hand-edited file.
  return raw.map((book, i) => {
    const parsed = bookSeedSchema.safeParse(book);
    if (!parsed.success)
      throw new Error(`books.json[${i}] is not a valid BookSeed: ${parsed.error.message}`);
    return parsed.data;
  });
}

async function setDemoPasswords(prisma: PrismaClient): Promise<"enabled" | "disabled"> {
  const enabled = demoAccountsEnabled(process.env);
  for (const account of Object.values(DEMO_ACCOUNTS)) {
    const user = await prisma.user.findUnique({ where: { email: account.email } });
    if (!user) continue;
    if (!enabled) {
      if (user.passwordHash) {
        await prisma.user.update({ where: { id: user.id }, data: { passwordHash: null } });
      }
      continue;
    }
    // The demo reader shows off the personal shelves, so it has consented (CHECKLIST 25.2):
    // set once, so the record of when stays put on reruns.
    if (account.email === DEMO_ACCOUNTS.customer.email && !user.personalizedAt) {
      await prisma.user.update({ where: { id: user.id }, data: { personalizedAt: new Date() } });
    }
    // argon2id with a random salt: only rehash when the stored hash doesn't match, so a
    // rerun leaves the row unchanged.
    if (user.passwordHash && (await verify(user.passwordHash, account.password))) continue;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hash(account.password),
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });
  }
  return enabled ? "enabled" : "disabled";
}

/** Emails earlier seed versions used (2026-11-03: the admin moved to DEMO_ACCOUNTS). */
const RETIRED_SEED_EMAILS = ["admin@shelfwise.dev"];

/** One key per person: the Open Library key, or the name when there is none. */
const authorKey = (author: BookSeed["authors"][number]) =>
  author.openLibraryKey ?? `name:${author.name}`;

async function seed(prisma: PrismaClient) {
  const books = loadBooks().sort((a, b) => a.isbn.localeCompare(b.isbn));

  /* ── Genres ─────────────────────────────────────────────────────────── */
  const genreIds = new Map<string, string>();
  for (const genre of [...GENRES].sort(
    (a, b) => Number(a.parent !== null) - Number(b.parent !== null),
  )) {
    const parentId = genre.parent ? genreIds.get(genre.parent)! : null;
    const row = await prisma.genre.upsert({
      where: { slug: genre.slug },
      create: { slug: genre.slug, name: genre.name, parentId },
      update: { name: genre.name, parentId },
    });
    genreIds.set(genre.slug, row.id);
  }

  /* ── Authors ────────────────────────────────────────────────────────── */
  const people = new Map<string, BookSeed["authors"][number]>();
  for (const book of books)
    for (const author of book.authors) people.set(authorKey(author), author);
  const sortedPeople = [...people.values()].sort((a, b) =>
    authorKey(a).localeCompare(authorKey(b)),
  );
  const authorSlugs = uniqueSlugs(
    sortedPeople,
    (author) => slugify(author.name),
    (author, attempt) =>
      attempt === 1 && author.openLibraryKey
        ? author.openLibraryKey.toLowerCase()
        : String(attempt),
  );
  const authorIds = new Map<string, string>();
  for (const author of sortedPeople) {
    // The portrait follows the source on every run: one whose licence no longer checks out
    // is removed (CHECKLIST 25.5).
    const photo = author.photo ?? Prisma.DbNull;
    const data = { name: author.name, openLibraryKey: author.openLibraryKey, photo };
    // Slugs are only set on create: a rerun never moves an existing URL.
    const row = author.openLibraryKey
      ? await prisma.author.upsert({
          where: { openLibraryKey: author.openLibraryKey },
          create: { ...data, slug: authorSlugs.get(author)! },
          update: { name: author.name, photo },
        })
      : await prisma.author.upsert({
          where: { slug: authorSlugs.get(author)! },
          create: { ...data, slug: authorSlugs.get(author)! },
          update: { name: author.name, photo },
        });
    authorIds.set(authorKey(author), row.id);
  }

  /* ── Works ──────────────────────────────────────────────────────────── */
  const workIds = new Map<string, string>();
  for (const book of books) {
    const key = book.work.openLibraryKey ?? `title:${book.work.title}`;
    if (workIds.has(key)) continue;
    const data = {
      title: book.work.title,
      firstPublishedYear: book.work.firstPublishedYear,
      awards: book.work.awards,
    };
    const row = book.work.openLibraryKey
      ? await prisma.work.upsert({
          where: { openLibraryKey: book.work.openLibraryKey },
          create: { ...data, openLibraryKey: book.work.openLibraryKey },
          update: data,
        })
      : ((await prisma.work.findFirst({
          where: { title: book.work.title, openLibraryKey: null },
        })) ?? (await prisma.work.create({ data })));
    workIds.set(key, row.id);
  }

  /* ── Series: hand-checked (prisma/seed/series.ts), refreshed every run ─ */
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

  /* ── Editions, with their credits and covers ────────────────────────── */
  const productSlugs = uniqueSlugs(
    books,
    (book) => slugify(`${book.title} ${book.format} ${book.language}`),
    (book, attempt) => (attempt === 1 ? book.isbn.slice(-4) : book.isbn),
  );
  for (const book of books) {
    const credits = book.authors.map((author, position) => ({
      authorId: authorIds.get(authorKey(author))!,
      role: author.role,
      position,
    }));
    const data = {
      workId: workIds.get(book.work.openLibraryKey ?? `title:${book.work.title}`)!,
      title: book.title,
      subtitle: book.subtitle,
      description: book.description,
      format: book.format,
      pages: book.pages,
      language: book.language,
      publishedYear: book.publishedYear,
      publisher: book.publisher,
      priceCents: book.priceCents,
      stock: book.stock,
      isActive: true,
      tags: book.tags,
      genreId: genreIds.get(book.genre)!,
      coverId: book.coverId,
      // Where to read it free (CHECKLIST 25.1); refreshed on every seed, like the price.
      readOnlineAccess: book.readOnline?.access ?? null,
      readOnlineUrl: book.readOnline?.url ?? null,
      // Edition details (CHECKLIST 25.1), from the record like the price.
      ...editionDetailsData(book),
      tableOfContents: book.tableOfContents,
      // Same transaction as the ProductAuthor rows (CHECKLIST 7.1): never out of step.
      authorNames: authorNamesFrom(
        book.authors.map((author, position) => ({ name: author.name, position })),
      ),
    };
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.upsert({
        where: { isbn: book.isbn },
        // An import, not a new arrival: followers aren't emailed about the seed's books
        // (CHECKLIST 25.5, NewBookNoticesService). Only set on create.
        create: {
          ...data,
          isbn: book.isbn,
          slug: productSlugs.get(book)!,
          announcedAt: new Date(),
        },
        update: data,
      });
      await tx.productAuthor.deleteMany({ where: { productId: product.id } });
      await tx.productAuthor.createMany({
        data: credits.map((credit) => ({ ...credit, productId: product.id })),
        skipDuplicates: true,
      });
    });
  }

  // Imported authors the catalog no longer credits (a corrected credit, say) lose their
  // page: an author page with no books is a dead end. Only Open Library authors with no
  // books left; anyone an admin added by hand (no Open Library key) stays.
  const staleAuthors = await prisma.author.deleteMany({
    where: {
      openLibraryKey: { not: null, notIn: sortedPeople.flatMap((a) => a.openLibraryKey ?? []) },
      products: { none: {} },
    },
  });

  /* ── Embeddings, computed here, never by the deployed API ───────────── */
  // SEED_SKIP_EMBEDDINGS=1 for a quick catalog-only seed (semantic search then has gaps).
  const embeddings =
    process.env.SEED_SKIP_EMBEDDINGS === "1" ? "skipped" : await seedEmbeddings(prisma);

  /* ── Users ──────────────────────────────────────────────────────────── */
  const today = new Date();
  const { customers, orders } = buildDemoData(books, today);
  // Accounts earlier versions of this seed created, now replaced by DEMO_ACCOUNTS.
  await prisma.user.deleteMany({
    where: { email: { in: RETIRED_SEED_EMAILS }, orders: { none: {} } },
  });
  const admin = DEMO_ACCOUNTS.admin;
  await prisma.user.upsert({
    where: { email: admin.email },
    create: { email: admin.email, name: admin.name, role: "ADMIN", emailVerifiedAt: today },
    update: { name: admin.name, role: "ADMIN" },
  });
  // Demo people this run no longer generates (e.g. after a seed change). Only seeded
  // customers use example.com, a reserved domain no real customer can have. Their
  // reviews go with them (cascade); their orders are rewritten below.
  const staleCustomers = await prisma.user.deleteMany({
    where: {
      email: { endsWith: "@example.com", notIn: customers.map((c) => c.email) },
      role: "CUSTOMER",
    },
  });
  const userIds: string[] = [];
  for (const customer of customers) {
    const row = await prisma.user.upsert({
      where: { email: customer.email },
      create: {
        email: customer.email,
        name: customer.name,
        role: "CUSTOMER",
        emailVerifiedAt: customer.createdAt,
        createdAt: customer.createdAt,
      },
      update: { name: customer.name },
    });
    userIds.push(row.id);
  }

  /* ── Demo account passwords: demo environments only ──────────────────── */
  const demoAccounts = await setDemoPasswords(prisma);

  /* ── Demo orders ────────────────────────────────────────────────────── */
  const productIds = new Map(
    (await prisma.product.findMany({ select: { id: true, isbn: true } })).map((p) => [
      p.isbn,
      p.id,
    ]),
  );
  const numbers = new Set(orders.map((order) => order.number));
  const stale = (await prisma.order.findMany({ select: { id: true, number: true } })).filter(
    (order) => DEMO_ORDER_NUMBER.test(order.number) && !numbers.has(order.number),
  );
  await prisma.order.deleteMany({ where: { id: { in: stale.map((order) => order.id) } } });

  for (const order of orders) {
    const data = {
      userId: order.customer === null ? null : userIds[order.customer]!,
      email: order.email,
      status: order.status,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      vatCents: order.vatCents,
      totalCents: order.totalCents,
      currency: "EUR",
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
    };
    const items = order.items.map(({ isbn, ...item }) => ({
      ...item,
      isbn,
      productId: productIds.get(isbn) ?? null,
    }));
    const signature = (
      lines: readonly { isbn: string; quantity: number; unitPriceCents: number }[],
    ) =>
      lines
        .map((line) => `${line.isbn}x${line.quantity}@${line.unitPriceCents}`)
        .sort()
        .join(",");
    await prisma.$transaction(async (tx) => {
      const row = await tx.order.upsert({
        where: { number: order.number },
        create: { ...data, number: order.number },
        update: data,
        include: { items: { select: { isbn: true, quantity: true, unitPriceCents: true } } },
      });
      // Rewrite the lines only when they changed, so a rerun keeps their ids too.
      if (signature(row.items) === signature(items)) return;
      await tx.orderItem.deleteMany({ where: { orderId: row.id } });
      await tx.orderItem.createMany({ data: items.map((item) => ({ ...item, orderId: row.id })) });
    });
  }

  /* ── Demo reviews ───────────────────────────────────────────────────── */
  const reviews = buildReviews(books, orders, customers.length, today);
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
  // Product.ratingAvg / ratingCount from every review in the database (CHECKLIST 7.1).
  await prisma.$executeRaw`
    UPDATE products p
    SET rating_avg = coalesce(r.avg, 0), rating_count = coalesce(r.count, 0)
    FROM (SELECT id FROM products) ids
    LEFT JOIN (
      SELECT product_id, round(avg(rating)::numeric, 2) AS avg, count(*) AS count
      FROM reviews GROUP BY product_id
    ) r ON r.product_id = ids.id
    WHERE p.id = ids.id`;

  /* ── Demo collections: created once, then the staff's ───────────────── */
  let collections = 0;
  for (const c of COLLECTIONS) {
    if (await prisma.collection.findUnique({ where: { slug: c.slug }, select: { id: true } })) {
      continue;
    }
    const day = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);
    const items = c.books.flatMap((b) => {
      const productId = productIds.get(b.isbn);
      return productId ? [{ productId, note: b.note }] : [];
    });
    await prisma.collection.create({
      data: {
        slug: c.slug,
        kind: c.kind,
        title: c.title,
        description: c.description,
        startsOn: day(c.startsOn),
        endsOn: day(c.endsOn),
        items: { create: items.map((item, position) => ({ ...item, position })) },
      },
    });
    collections++;
  }

  return {
    genres: GENRES.length,
    collections,
    authors: sortedPeople.length,
    works: workIds.size,
    series: SERIES.length,
    seriesWorks,
    products: books.length,
    users: customers.length + 1,
    orders: orders.length,
    staleOrdersRemoved: stale.length,
    reviews: reviews.length,
    demoAccounts,
    staleCustomersRemoved: staleCustomers.count,
    embeddings,
    staleReviewsRemoved: staleReviews.length,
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
