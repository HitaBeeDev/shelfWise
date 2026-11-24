import {
  type AdminBook,
  allowedOrderActions,
  type BookInput,
  type OrderStatus,
} from "@shelfwise/shared";

import type { MockProduct } from "../data/catalog";
import { slugify } from "../data/catalog";
import { db, type MockOrder, nextId } from "../db";
import { badRequest, conflict, handle, notFound, paginate } from "../define";
import { findAuthor } from "../search";
import { mockShipment } from "./after-sales";
import { toSummary } from "./catalog";
import { publicOrder, setStatus, takeStock, toOrderSummary } from "./orders";

const PAID_OR_LATER: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];
const DAY = 86_400_000;

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function toAdminBook(p: MockProduct): AdminBook {
  return { ...p };
}

function findOrder(id: string | undefined): MockOrder {
  const order = db.orders.find((o) => o.id === id);
  if (!order) throw notFound("Order");
  return order;
}

function findProduct(id: string | undefined): MockProduct {
  const product = db.products.find((p) => p.id === id);
  if (!product) throw notFound("Book");
  return product;
}

/** Stock reserved by authorised-but-not-captured orders. */
function reservedFor(productId: string): number {
  return db.orders
    .filter((o) => o.status === "AUTHORIZED")
    .flatMap((o) => o.items)
    .filter((i) => i.productId === productId)
    .reduce((n, i) => n + i.quantity, 0);
}

/** Applies a (partial) book input to a product, resolving ids to embedded refs. */
function applyBookInput(target: MockProduct, input: Partial<BookInput>) {
  if (input.work) {
    if ("id" in input.work) {
      if (!db.works.some((w) => w.id === (input.work as { id: string }).id)) throw notFound("Work");
      target.workId = input.work.id;
    } else {
      const work = {
        id: nextId("wrk"),
        title: input.work.title,
        openLibraryKey: null,
        firstPublishedYear: null,
      };
      db.works.push(work);
      target.workId = work.id;
    }
  }
  if (input.authors) {
    target.authors = input.authors.map((credit, position) => {
      const author = db.authors.find((a) => a.id === credit.authorId);
      if (!author)
        throw badRequest("Unknown author", { fieldErrors: { authors: ["Unknown author."] } });
      return {
        author: { id: author.id, slug: author.slug, name: author.name },
        role: credit.role,
        position,
      };
    });
    target.authorNames = target.authors.map((a) => a.author.name).join(", ");
  }
  if (input.genreId) {
    const genre = db.genres.find((g) => g.id === input.genreId);
    if (!genre) throw badRequest("Unknown genre", { fieldErrors: { genreId: ["Unknown genre."] } });
    target.genre = { id: genre.id, slug: genre.slug, name: genre.name };
  }
  const { work: _w, authors: _a, genreId: _g, customCover, ...plain } = input;
  Object.assign(target, plain);
  if (customCover !== undefined) {
    target.customCover = customCover;
    target.coverUrl = customCover?.url ?? null;
  }
  target.updatedAt = new Date().toISOString();
}

export const adminHandlers = [
  handle("admin.kpis", () => {
    const now = Date.now();
    const today = startOfToday();
    const paid = db.orders.filter((o) => PAID_OR_LATER.includes(o.status));
    const since = (from: number) => paid.filter((o) => Date.parse(o.createdAt) >= from);
    const period = (fn: (orders: MockOrder[]) => number) => ({
      today: fn(since(today)),
      last7Days: fn(since(now - 7 * DAY)),
      last30Days: fn(since(now - 30 * DAY)),
    });
    const revenue = (orders: MockOrder[]) => orders.reduce((s, o) => s + o.totals.totalCents, 0);
    const last30 = since(now - 30 * DAY);

    const units = new Map<string, { units: number; revenue: number }>();
    for (const item of last30.flatMap((o) => o.items)) {
      if (!item.productId) continue; // deleted edition: not a bestseller any more
      const entry = units.get(item.productId) ?? { units: 0, revenue: 0 };
      entry.units += item.quantity;
      entry.revenue += item.lineTotalCents;
      units.set(item.productId, entry);
    }

    return {
      revenueCents: period(revenue),
      orders: period((o) => o.length),
      averageOrderValueCents: last30.length ? Math.round(revenue(last30) / last30.length) : 0,
      lowStockCount: db.products.filter((p) => p.isActive && p.stock <= p.lowStockThreshold).length,
      topBooks: [...units]
        .sort((a, b) => b[1].units - a[1].units)
        .slice(0, 5)
        .flatMap(([productId, stats]) => {
          const product = db.products.find((p) => p.id === productId);
          return product
            ? [{ product: toSummary(product), unitsSold: stats.units, revenueCents: stats.revenue }]
            : [];
        }),
      revenueSeries: Array.from({ length: 30 }, (_, i) => {
        const dayStart = today - (29 - i) * DAY;
        const orders = paid.filter((o) => {
          const t = Date.parse(o.createdAt);
          return t >= dayStart && t < dayStart + DAY;
        });
        const date = new Date(dayStart);
        const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        return { date: iso, revenueCents: revenue(orders), orders: orders.length };
      }),
    };
  }),

  /* ── Orders ── */

  handle("admin.orders.list", ({ query }) => {
    const q = query.q?.toLowerCase();
    const orders = db.orders.filter(
      (o) =>
        (!query.status || o.status === query.status) &&
        (!query.from || o.createdAt.slice(0, 10) >= query.from) &&
        (!query.to || o.createdAt.slice(0, 10) <= query.to) &&
        (!q || o.number.toLowerCase().includes(q) || o.email.includes(q)) &&
        (!query.updatedSince ||
          Date.parse(o.history.at(-1)?.at ?? o.createdAt) > Date.parse(query.updatedSince)),
    );
    return paginate(orders.map(toOrderSummary), query.page, query.limit);
  }),

  handle("admin.orders.get", ({ params }) => publicOrder(findOrder(params.id))),

  handle("admin.orders.updateStatus", ({ params, body }) => {
    const order = findOrder(params.id);
    const illegal = () =>
      conflict(
        `Can't ${body.action.toLowerCase()} an order that is ${order.status.toLowerCase()}.`,
      );
    if (!allowedOrderActions(order.status).includes(body.action)) throw illegal();

    switch (body.action) {
      case "FULFIL":
        if (order.status !== "PAID") throw illegal();
        setStatus(order, "FULFILLED");
        break;
      case "SHIP": {
        if (order.status !== "FULFILLED") throw illegal();
        // ★ A parcel (CHECKLIST 25.9), like the API: SHIPPED with the last one.
        const lines = body.itemIds
          ? order.items.filter((i) => body.itemIds!.includes(i.id))
          : order.items.filter(
              (i) => !order.shipments.some((sh) => sh.items.some((x) => x.title === i.title)),
            );
        order.shipments.push(mockShipment(body.trackingNumber, order.shippingMethod, lines));
        const shippedAll = order.items.every((i) =>
          order.shipments.some((sh) => sh.items.some((x) => x.title === i.title)),
        );
        if (shippedAll) {
          order.trackingNumber = body.trackingNumber;
          setStatus(order, "SHIPPED");
        }
        break;
      }
      case "DELIVER":
        if (order.status !== "SHIPPED") throw illegal();
        setStatus(order, "DELIVERED");
        break;
      case "CANCEL":
        if (order.status === "PENDING") {
          order.cancelReason = body.reason;
          setStatus(order, "CANCELLED");
        } else if (order.status === "AUTHORIZED") {
          // Release the authorisation and the reserved stock.
          for (const item of order.items) takeStock(item.productId, -item.quantity);
          order.cancelReason = body.reason;
          setStatus(order, "CANCELLED");
        } else if (order.status === "PAID" || order.status === "FULFILLED") {
          // Captured money goes back as a refund.
          for (const item of order.items) takeStock(item.productId, -item.quantity);
          setStatus(order, "REFUNDED");
        } else {
          throw illegal();
        }
        break;
    }
    return publicOrder(order);
  }),

  /* ── Books ── */

  handle("admin.books.list", ({ query }) => {
    const q = query.q?.toLowerCase();
    const books = db.products.filter(
      (p) =>
        (query.active === "all" || String(p.isActive) === query.active) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.authorNames.toLowerCase().includes(q) ||
          p.isbn.includes(q)),
    );
    return paginate(
      books.map((p) => ({
        ...toSummary(p),
        isbn: p.isbn,
        isActive: p.isActive,
        updatedAt: p.updatedAt,
      })),
      query.page,
      query.limit,
    );
  }),

  handle("admin.books.get", ({ params }) => toAdminBook(findProduct(params.id))),

  handle("admin.books.create", ({ body }) => {
    if (db.products.some((p) => p.isbn === body.isbn)) {
      throw conflict("A book with this ISBN already exists.", {
        fieldErrors: { isbn: ["A book with this ISBN already exists."] },
      });
    }
    let slug = `${slugify(body.title)}-${body.format.toLowerCase()}`;
    if (db.products.some((p) => p.slug === slug)) slug = `${slug}-${body.isbn.slice(-4)}`;
    const now = new Date().toISOString();
    const product = {
      id: nextId("prd"),
      slug,
      coverUrl: null,
      readOnline: null,
      tableOfContents: [],
      editorialReviews: [],
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: now,
    } as unknown as MockProduct;
    applyBookInput(product, body);
    db.products.push(product);
    return toAdminBook(product);
  }),

  handle("admin.books.update", ({ params, body }) => {
    const product = findProduct(params.id);
    if (body.isbn && db.products.some((p) => p.isbn === body.isbn && p.id !== product.id)) {
      throw conflict("A book with this ISBN already exists.", {
        fieldErrors: { isbn: ["A book with this ISBN already exists."] },
      });
    }
    applyBookInput(product, body);
    return toAdminBook(product);
  }),

  handle("admin.books.deactivate", ({ params }) => {
    findProduct(params.id).isActive = false;
  }),

  handle("admin.isbnLookup", ({ params }) => {
    const known = db.products.find((p) => p.isbn === params.isbn);
    if (!known) throw notFound("No Open Library edition for this ISBN");
    return {
      title: known.title,
      subtitle: known.subtitle,
      pages: known.pages,
      publishedYear: known.publishedYear,
      publisher: known.publisher,
      coverId: known.coverId,
      authorNames: known.authors.map((a) => a.author.name),
      description: known.description,
    };
  }),

  /* ── Authors & works ── */

  handle("admin.authors.search", ({ query }) => {
    const q = query.q.toLowerCase();
    const matches = db.authors.filter((a) => a.name.toLowerCase().includes(q));
    const fuzzy = matches.length === 0 ? findAuthor(query.q) : null;
    const items = (fuzzy ? [fuzzy] : matches)
      .slice(0, 10)
      .map((a) => ({ id: a.id, slug: a.slug, name: a.name }));
    return { items };
  }),

  handle("admin.authors.create", ({ body }) => {
    let slug = slugify(body.name);
    if (db.authors.some((a) => a.slug === slug)) slug = `${slug}-${db.authors.length}`;
    const author = {
      id: nextId("aut"),
      slug,
      name: body.name,
      openLibraryKey: null,
      bio: body.bio,
      photo: null,
    };
    db.authors.push(author);
    return author;
  }),

  handle("admin.authors.update", ({ params, body }) => {
    const author = db.authors.find((a) => a.id === params.id);
    if (!author) throw notFound("Author");
    Object.assign(author, body);
    return author;
  }),

  handle("admin.works.create", ({ body }) => {
    const work = {
      id: nextId("wrk"),
      title: body.title,
      openLibraryKey: null,
      firstPublishedYear: body.firstPublishedYear,
    };
    db.works.push(work);
    return work;
  }),

  /* ── Inventory ── */

  handle("admin.inventory.list", ({ query }) => {
    const rows = db.products
      .filter((p) => query.lowStockOnly === "false" || p.stock <= p.lowStockThreshold)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({
        ...toSummary(p),
        isbn: p.isbn,
        lowStockThreshold: p.lowStockThreshold,
        reserved: reservedFor(p.id),
      }));
    return paginate(rows, query.page, query.limit);
  }),

  handle("admin.inventory.update", ({ params, body }) => {
    const product = findProduct(params.productId);
    if (body.mode === "add") product.stock += body.quantity;
    if (body.mode === "set") product.stock = body.stock;
    if (body.mode === "threshold") product.lowStockThreshold = body.lowStockThreshold;
    return {
      ...toSummary(product),
      isbn: product.isbn,
      lowStockThreshold: product.lowStockThreshold,
      reserved: reservedFor(product.id),
    };
  }),

  /* ── Customers & search insights ── */

  handle("admin.customers.list", ({ query }) => {
    const q = query.q?.toLowerCase();
    const rows = db.users
      .filter((u) => u.role === "CUSTOMER")
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q))
      .map((u) => {
        const orders = db.orders.filter((o) => o.userId === u.id);
        const paid = orders.filter((o) => PAID_OR_LATER.includes(o.status));
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          orderCount: orders.length,
          lifetimeValueCents: paid.reduce((s, o) => s + o.totals.totalCents, 0),
          lastOrderNumber: orders[0]?.number ?? null,
          createdAt: u.createdAt,
        };
      })
      .sort((a, b) => b.lifetimeValueCents - a.lifetimeValueCents);
    return paginate(rows, query.page, query.limit);
  }),

  handle("admin.searchInsights", ({ query }) => {
    const log = db.searchLog.filter((s) => s.at >= Date.now() - query.days * DAY);
    const byQuery = new Map<string, { count: number; clicks: number; zero: number }>();
    for (const s of log) {
      const key = s.query.toLowerCase();
      const entry = byQuery.get(key) ?? { count: 0, clicks: 0, zero: 0 };
      entry.count++;
      if (s.clickedSlug) entry.clicks++;
      if (s.resultSlugs.length === 0) entry.zero++;
      byQuery.set(key, entry);
    }
    const latencies = log.map((s) => s.latencyMs).sort((a, b) => a - b);
    const total = log.length;
    return {
      totalSearches: total,
      clickThroughRate: total ? log.filter((s) => s.clickedSlug).length / total : 0,
      zeroResultRate: total ? log.filter((s) => s.resultSlugs.length === 0).length / total : 0,
      p95LatencyMs: latencies[Math.floor(latencies.length * 0.95)] ?? 0,
      topQueries: [...byQuery]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 10)
        .map(([q, e]) => ({ query: q, count: e.count, clickThroughRate: e.clicks / e.count })),
      zeroResultQueries: [...byQuery]
        .filter(([, e]) => e.zero > 0)
        .sort((a, b) => b[1].zero - a[1].zero)
        .slice(0, 10)
        .map(([q, e]) => ({ query: q, count: e.zero })),
    };
  }),

  /* ── Uploads ── */

  handle("admin.uploads.sign", ({ request }) => ({
    // A Cloudinary-shaped answer for tests; nothing listens at this URL.
    uploadUrl: new URL("/__mock/cloudinary/upload", request.url).toString(),
    apiKey: "mock-api-key",
    timestamp: Math.floor(Date.now() / 1000),
    signature: "mock-signature",
    folder: "shelfwise/dev/covers",
    allowedFormats: ["jpg", "png", "webp"],
    maxFileSizeBytes: 5 * 1024 * 1024,
  })),

  /* ── Health ── */

  handle("health.live", () => ({ status: "ok" as const })),
  handle("health.ready", () => ({
    status: "ok" as const,
    checks: { database: "up" as const, redis: "up" as const },
  })),
];
