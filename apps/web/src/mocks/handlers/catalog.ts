import {
  AGE_RANGES,
  authorSortKey,
  type Award,
  BESTSELLER_WINDOW_DAYS,
  type BookListQuery,
  type CatalogFacets,
  type ProductSummary,
  SPECIAL_EDITION_FEATURES,
} from "@shelfwise/shared";

import { hash, type MockProduct } from "../data/catalog";
import { db, nextId, shopFacts } from "../db";
import { conflict, handle, notFound, paginate } from "../define";

export function toSummary(p: MockProduct): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    workId: p.workId,
    title: p.title,
    authorNames: p.authorNames,
    format: p.format,
    language: p.language,
    pages: p.pages,
    priceCents: p.priceCents,
    stock: p.stock,
    coverId: p.coverId,
    coverUrl: p.coverUrl,
    genre: p.genre,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
  };
}

/** Mock works have no Wikidata awards: about one in five wins a made-up prize, stably. */
export function mockAwards(workId: string): Award[] {
  if (shopFacts) return shopFacts.awards.get(workId) ?? [];
  const h = hash(workId);
  return h % 5 === 0 ? [{ name: "Mock Book Prize", result: "won", year: 2000 + (h % 25) }] : [];
}

export const activeProducts = () => db.products.filter((p) => p.isActive);

export function findActiveBySlug(slug: string): MockProduct {
  const product = db.products.find((p) => p.slug === slug && p.isActive);
  if (!product) throw notFound("Book");
  return product;
}

/** The active books behind a list of slugs, in its order. */
function bySlugs(slugs: string[]): MockProduct[] {
  return slugs.flatMap((slug) => db.products.find((p) => p.slug === slug && p.isActive) ?? []);
}

function findSeries(slug: string | undefined) {
  const series = shopFacts?.series.find((s) => s.slug === slug);
  if (!series) throw notFound("Series");
  return series;
}

/** A genre slug matches its own books and, for a parent genre, all of its children's. */
function inGenre(product: MockProduct, genreSlug: string): boolean {
  if (product.genre.slug === genreSlug) return true;
  const parent = db.genres.find((g) => g.slug === genreSlug);
  return parent
    ? db.genres.some((g) => g.parentId === parent.id && g.id === product.genre.id)
    : false;
}

const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });

/** Like the API: copies in paid orders over the bestseller window, per edition. */
function soldCopies(): Map<string, number> {
  const since = new Date(Date.now() - BESTSELLER_WINDOW_DAYS * 86_400_000).toISOString();
  const sold = new Map<string, number>();
  for (const order of db.orders) {
    if (!["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(order.status)) continue;
    if (order.createdAt < since) continue;
    for (const item of order.items) {
      if (item.productId) sold.set(item.productId, (sold.get(item.productId) ?? 0) + item.quantity);
    }
  }
  return sold;
}

function filterBooks(q: BookListQuery): MockProduct[] {
  const books = activeProducts().filter(
    (p) =>
      (!q.genre || inGenre(p, q.genre)) &&
      (!q.author || p.authors.some((a) => a.author.slug === q.author)) &&
      (!q.publisher || p.publisher.toLowerCase() === q.publisher.toLowerCase()) &&
      (!q.age ||
        (p.readingAgeMin !== null &&
          p.readingAgeMin >= AGE_RANGES[q.age].minAge &&
          p.readingAgeMin <= AGE_RANGES[q.age].maxAge)) &&
      (q.edition !== "signed" || p.editionFeatures.includes("signed")) &&
      (q.edition !== "special" ||
        p.editionFeatures.some((f) =>
          (SPECIAL_EDITION_FEATURES as readonly string[]).includes(f),
        )) &&
      (q.priceMinCents === undefined || p.priceCents >= q.priceMinCents) &&
      (q.priceMaxCents === undefined || p.priceCents <= q.priceMaxCents) &&
      (!q.format || p.format === q.format) &&
      (!q.language || p.language === q.language) &&
      (q.pagesMin === undefined || p.pages >= q.pagesMin) &&
      (q.pagesMax === undefined || p.pages <= q.pagesMax) &&
      (q.publishedAfter === undefined || p.publishedYear >= q.publishedAfter) &&
      (q.publishedBefore === undefined || p.publishedYear <= q.publishedBefore) &&
      // In stock by default, like the real API.
      (q.inStock === false || p.stock > 0) &&
      (!q.tag || p.tags.includes(q.tag)) &&
      (q.ratingMin === undefined || p.ratingAvg >= q.ratingMin) &&
      (!q.awardWinner || mockAwards(p.workId).some((a) => a.result === "won")),
  );

  const sold = q.sort === "bestselling" ? soldCopies() : new Map<string, number>();
  const sorters: Record<BookListQuery["sort"], (a: MockProduct, b: MockProduct) => number> = {
    relevance: (a, b) => b.ratingCount - a.ratingCount,
    price_asc: (a, b) => a.priceCents - b.priceCents,
    price_desc: (a, b) => b.priceCents - a.priceCents,
    newest: (a, b) => b.publishedYear - a.publishedYear,
    rating: (a, b) => b.ratingAvg - a.ratingAvg,
    added: (a, b) => b.createdAt.localeCompare(a.createdAt),
    bestselling: (a, b) =>
      (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0) || b.ratingCount - a.ratingCount,
    title: (a, b) => collator.compare(a.title, b.title),
    author: (a, b) => {
      const first = (p: MockProduct) => p.authors.find((c) => c.role === "AUTHOR")?.author.name;
      const [x, y] = [first(a), first(b)];
      if (!x || !y) return x === y ? 0 : x ? -1 : 1;
      return (
        collator.compare(authorSortKey(x), authorSortKey(y)) || collator.compare(a.title, b.title)
      );
    },
  };
  return books.sort(sorters[q.sort]);
}

/** Like `GET /books/facets`: in-stock books in the genre, publishers and authors A–Z. */
export function catalogFacets(genre?: string): CatalogFacets {
  const books = activeProducts().filter((p) => p.stock > 0 && (!genre || inGenre(p, genre)));
  const publishers = new Map<string, number>();
  const authors = new Map<string, { slug: string; name: string; count: number }>();
  for (const book of books) {
    publishers.set(book.publisher, (publishers.get(book.publisher) ?? 0) + 1);
    for (const credit of book.authors) {
      if (credit.role !== "AUTHOR") continue;
      const entry = authors.get(credit.author.slug);
      if (entry) entry.count++;
      else authors.set(credit.author.slug, { ...credit.author, count: 1 });
    }
  }
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "de", { sensitivity: "base" });
  return {
    publishers: [...publishers].map(([name, count]) => ({ name, count })).sort(byName),
    authors: [...authors.values()]
      .map(({ slug, name, count }) => ({ slug, name, count }))
      .sort(byName),
  };
}

/** Mock "books like this": same genre first, then shared tags. Real version uses embeddings. */
export function similarTo(product: MockProduct, limit = 8): MockProduct[] {
  const known = shopFacts?.similar.get(product.slug);
  if (known) return bySlugs(known).filter((p) => p.stock > 0);
  const tags = new Set(product.tags);
  const seenWorks = new Set([product.workId]);
  return activeProducts()
    .filter((p) => p.workId !== product.workId && p.stock > 0)
    .map((p) => ({
      p,
      score: (p.genre.id === product.genre.id ? 3 : 0) + p.tags.filter((t) => tags.has(t)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.p.ratingAvg - a.p.ratingAvg)
    .map(({ p }) => p)
    .filter((p) => (seenWorks.has(p.workId) ? false : (seenWorks.add(p.workId), true)))
    .slice(0, limit);
}

export const catalogHandlers = [
  handle("books.list", ({ query }) => {
    // The mock has no Open Library: its books are the shop's own, as with live discovery off.
    return {
      ...paginate(filterBooks(query).map(toSummary), query.page, query.limit),
      catalog: { source: "shop" as const, reason: "live-off" as const },
    };
  }),

  // Series are hand-checked seed data for the real catalog; the tests' sample
  // has none, so every series is unknown there, like a wrong slug on the API.
  handle("series.get", ({ params }) => {
    const series = findSeries(params.slug);
    const withBooks = <T extends { books: string[] }>(group: T) => ({
      ...group,
      books: bySlugs(group.books).map(toSummary),
    });
    return {
      ...series,
      volumes: series.volumes.map(withBooks),
      boxSets: series.boxSets.map(withBooks),
      companions: series.companions.map(withBooks),
    };
  }),
  handle("series.owned", ({ params, user }) => {
    const series = findSeries(params.slug);
    const bought = new Set(
      db.orders
        .filter(
          (o) =>
            o.userId === user?.id &&
            ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(o.status),
        )
        .flatMap((o) => o.items.map((i) => db.products.find((p) => p.id === i.productId)?.workId)),
    );
    const boxed = series.boxSets.filter((b) => bought.has(b.workId)).flatMap((b) => b.covers);
    const volumes = series.volumes.filter((v) => bought.has(v.workId)).map((v) => v.position);
    return {
      positions: [...new Set([...volumes, ...boxed])].sort((a, b) => a - b),
      workIds: [...series.volumes, ...series.boxSets, ...series.companions]
        .map((w) => w.workId)
        .filter((id) => bought.has(id)),
    };
  }),
  // Before `books.get`, whose `:slug` would take "facets".
  handle("books.facets", ({ query }) => catalogFacets(query.genre)),
  handle("books.get", ({ params }) => {
    const product = findActiveBySlug(params.slug ?? "");
    const work = db.works.find((w) => w.id === product.workId);
    if (!work) throw notFound("Work");
    const { isActive: _active, lowStockThreshold: _t, customCover: _c, ...detail } = product;
    return {
      ...detail,
      work,
      awards: mockAwards(product.workId),
      otherEditions: activeProducts()
        .filter((p) => p.workId === product.workId && p.id !== product.id)
        .map((p) => ({
          id: p.id,
          slug: p.slug,
          isbn: p.isbn,
          format: p.format,
          language: p.language,
          priceCents: p.priceCents,
          stock: p.stock,
          outOfPrint: p.outOfPrint,
        })),
      series: shopFacts?.bookSeries.get(product.slug) ?? null,
    };
  }),

  handle("books.similar", ({ params }) => {
    const product = findActiveBySlug(params.slug ?? "");
    return { items: db.settings.empty ? [] : similarTo(product).map(toSummary) };
  }),

  handle("books.reviews", ({ params, query }) => {
    const product = findActiveBySlug(params.slug ?? "");
    const reviews = db.reviews
      .filter((r) => r.productId === product.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    for (const r of reviews) distribution[r.rating - 1] = (distribution[r.rating - 1] ?? 0) + 1;
    const { items, pageInfo } = paginate(
      reviews.map(({ productId: _p, userId: _u, ...review }) => review),
      query.page,
      query.limit,
    );
    return {
      items,
      pageInfo,
      summary: {
        ratingAvg: reviews.length
          ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
          : 0,
        ratingCount: reviews.length,
        distribution,
      },
    };
  }),

  handle("books.createReview", ({ params, body, user }) => {
    const product = findActiveBySlug(params.slug ?? "");
    if (!user) throw notFound("User");
    const bought = db.orders.some(
      (o) =>
        o.userId === user.id &&
        ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(o.status) &&
        o.items.some((i) => i.productId === product.id),
    );
    // One review per user per book: replace the old one.
    db.reviews = db.reviews.filter((r) => !(r.productId === product.id && r.userId === user.id));
    const [first = "", last = ""] = user.name.split(" ");
    const review = {
      id: nextId("rev"),
      rating: body.rating,
      body: body.body,
      authorName: last ? `${first} ${last.charAt(0)}.` : first,
      verifiedPurchase: bought,
      createdAt: new Date().toISOString(),
    };
    db.reviews.push({ ...review, productId: product.id, userId: user.id });
    return review;
  }),

  // Like the API: only for a sold-out book (409 while in stock); asking twice is asking once.
  handle("books.notifyMeStatus", ({ params, user }) => {
    const product = findActiveBySlug(params.slug ?? "");
    if (!user) throw notFound("User");
    return {
      subscribed: db.backInStock.some((s) => s.userId === user.id && s.productId === product.id),
    };
  }),

  handle("books.notifyMe", ({ params, user }) => {
    const product = findActiveBySlug(params.slug ?? "");
    if (!user) throw notFound("User");
    if (product.stock > 0) throw conflict("This book is in stock: you can order it now.");
    if (product.outOfPrint) throw conflict("This edition is out of print: it won't be back.");
    const known = db.backInStock.some((s) => s.userId === user.id && s.productId === product.id);
    if (!known) db.backInStock.push({ userId: user.id, productId: product.id });
  }),

  handle("books.cancelNotifyMe", ({ params, user }) => {
    const product = findActiveBySlug(params.slug ?? "");
    if (!user) throw notFound("User");
    db.backInStock = db.backInStock.filter(
      (s) => !(s.userId === user.id && s.productId === product.id),
    );
  }),

  handle("authors.get", ({ params }) => {
    const author = db.authors.find((a) => a.slug === params.slug);
    if (!author) throw notFound("Author");
    return {
      ...author,
      books: activeProducts()
        .filter((p) => p.authors.some((c) => c.author.id === author.id))
        .map(toSummary),
      series: shopFacts?.authorSeries.get(author.slug) ?? [],
    };
  }),

  handle("genres.tree", () => {
    const count = (genreId: string) =>
      activeProducts().filter(
        (p) =>
          p.genre.id === genreId ||
          db.genres.some((g) => g.id === p.genre.id && g.parentId === genreId),
      ).length;
    return db.genres
      .filter((g) => g.parentId === null)
      .map((parent) => ({
        ...parent,
        bookCount: count(parent.id),
        children: db.genres
          .filter((g) => g.parentId === parent.id)
          .map((child) => ({ ...child, bookCount: count(child.id) })),
      }));
  }),

  // Same rules as the API: active books, their authors and series dated by the newest one.
  handle("sitemap.entries", () => {
    const books = activeProducts();
    const authors = new Map<string, string>();
    for (const p of books) {
      for (const { author } of p.authors) {
        const seen = authors.get(author.slug);
        if (!seen || p.updatedAt > seen) authors.set(author.slug, p.updatedAt);
      }
    }
    const bySlug = (a: { slug: string }, b: { slug: string }) => a.slug.localeCompare(b.slug);
    return {
      books: books.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })).sort(bySlug),
      authors: [...authors].map(([slug, updatedAt]) => ({ slug, updatedAt })).sort(bySlug),
      series: (shopFacts?.series ?? [])
        .map((s) => ({
          slug: s.slug,
          updatedAt: [...s.volumes, ...s.boxSets, ...s.companions]
            .flatMap((group) => bySlugs(group.books))
            .reduce((newest, p) => (p.updatedAt > newest ? p.updatedAt : newest), ""),
        }))
        .filter((s) => s.updatedAt !== ""),
    };
  }),
];
