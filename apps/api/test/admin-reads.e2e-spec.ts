import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  adminBookListResponseSchema,
  adminKpisSchema,
  adminOrderListResponseSchema,
  customerListResponseSchema,
  inventoryResponseSchema,
  orderSchema,
  type OrderStatus,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminDashboardService } from "../src/modules/admin/admin-dashboard.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ The admin panel's read routes (CHECKLIST 18) over HTTP against Postgres, with real
 * admin tokens. The orders here are dated in 2399, so the dashboard's numbers can be
 * checked exactly (the service is asked "as of" then) while other files add orders.
 */
describe("admin read routes (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `admin-reads-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID(); // active, stock 2, alert at 5
  const oldBook = randomUUID(); // inactive, sold out
  const isbn = testIsbn();
  const customer = randomUUID();
  const quietCustomer = randomUUID();
  const admin = randomUUID();
  let role: "ADMIN" | "CUSTOMER" | null = "ADMIN";

  /** "Now" for the dashboard: 1 July 2399, 12:00 in Berlin (summer time). */
  const NOW = new Date("2399-07-01T10:00:00Z");
  const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);
  const orders: Record<string, string> = {};

  const order = async (
    name: string,
    status: OrderStatus,
    createdAt: Date,
    totalCents: number,
    item: { productId: string; quantity: number; unitPriceCents: number },
    userId: string | null = null,
  ) => {
    const id = randomUUID();
    orders[name] = id;
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId,
        email,
        status,
        subtotalCents: totalCents,
        shippingCents: 0,
        vatCents: 0,
        totalCents,
        shippingAddress: {
          fullName: "A Reader",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
        },
        createdAt,
        items: {
          create: [
            {
              ...item,
              title: "T",
              authorNames: "A",
              format: "PAPERBACK",
              isbn,
              vatRateBps: 700,
            },
          ],
        },
      },
    });
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(
      signedInAs(app, () => (role ? { id: role === "ADMIN" ? admin : customer, role } : null)),
    );
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);

    await prisma.genre.create({ data: { id: genreId, slug: `admin-reads-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    const product = (id: string, title: string, extra: object) =>
      prisma.product.create({
        data: {
          id,
          slug: `admin-reads-${tag}-${id.slice(0, 4)}`,
          isbn: id === book ? isbn : testIsbn(),
          workId,
          genreId,
          title,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1000,
          ...extra,
        },
      });
    await product(book, `Admin reads ${tag}`, { stock: 2, lowStockThreshold: 5 });
    await product(oldBook, `Admin reads ${tag} old`, { stock: 0, isActive: false });
    await prisma.user.createMany({
      data: [
        { id: customer, email: `admin-reads-${tag}-a@example.test`, name: `Reader ${tag}` },
        { id: quietCustomer, email: `admin-reads-${tag}-b@example.test`, name: `Quiet ${tag}` },
        {
          id: admin,
          email: `admin-reads-${tag}-c@example.test`,
          name: `Admin ${tag}`,
          role: "ADMIN",
        },
      ],
    });

    const p = (quantity: number) => ({ productId: book, quantity, unitPriceCents: 1000 });
    const q = (quantity: number) => ({ productId: oldBook, quantity, unitPriceCents: 500 });
    await order("today", "PAID", hoursAgo(1), 3000, p(2), customer);
    // 00:30 in Berlin on 1 July, still 30 June in UTC: Berlin's "today".
    await order("justAfterMidnight", "PAID", new Date("2399-06-30T22:30:00Z"), 500, q(1));
    await order("threeDaysAgo", "DELIVERED", hoursAgo(72), 2000, p(1), customer);
    await order("twentyDaysAgo", "PAID", hoursAgo(20 * 24), 1000, q(1));
    await order("refunded", "REFUNDED", hoursAgo(48), 5000, p(1), customer);
    await order("authorised", "AUTHORIZED", hoursAgo(1), 4000, p(3));
    await order("fortyDaysAgo", "PAID", hoursAgo(40 * 24), 9999, p(1));
    // An old order that moved recently (the live feed's catch-up must find it).
    await prisma.orderStatusEvent.create({
      data: { orderId: orders.twentyDaysAgo!, status: "PAID", at: hoursAgo(0.5) },
    });
  }, 60_000);

  afterEach(() => {
    role = "ADMIN";
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: [book, oldBook] } } });
      await prisma.user.deleteMany({ where: { id: { in: [customer, quietCustomer, admin] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const get = (route: string) => request(app.getHttpServer()).get(`/api/v1/admin/${route}`);

  it("★ admins only: a guest gets 401, a customer 403", async () => {
    role = null;
    await get("kpis").expect(401);
    role = "CUSTOMER";
    for (const route of ["kpis", "orders", "books", "inventory", "customers"]) {
      await get(route).expect(403);
    }
  });

  describe("GET /admin/kpis", () => {
    it("answers in the contract's shape", async () => {
      adminKpisSchema.parse((await get("kpis").expect(200)).body);
    });

    it("★ counts PAID and later only, by Berlin day and rolling 7 / 30 days", async () => {
      const kpis = adminKpisSchema.parse(await app.get(AdminDashboardService).kpis(NOW));
      // Refunded, authorised and 40-day-old orders don't count.
      expect(kpis.revenueCents).toEqual({ today: 3500, last7Days: 5500, last30Days: 6500 });
      expect(kpis.orders).toEqual({ today: 2, last7Days: 3, last30Days: 4 });
      expect(kpis.averageOrderValueCents).toBe(1625);
      expect(kpis.topBooks.map((t) => [t.product.id, t.unitsSold, t.revenueCents])).toEqual([
        [book, 3, 3000],
        [oldBook, 2, 1000], // inactive now, but it sold
      ]);
    });

    it("★ has a point for each of the last 30 Berlin days, oldest first", async () => {
      const { revenueSeries } = await app.get(AdminDashboardService).kpis(NOW);
      expect(revenueSeries).toHaveLength(30);
      expect(revenueSeries[0]!.date).toBe("2399-06-02");
      expect(revenueSeries.at(-1)).toEqual({ date: "2399-07-01", revenueCents: 3500, orders: 2 });
      expect(revenueSeries.find((d) => d.date === "2399-06-28")).toMatchObject({
        revenueCents: 2000,
      });
      expect(revenueSeries.find((d) => d.date === "2399-06-30")).toMatchObject({ orders: 0 });
      expect(revenueSeries.reduce((n, d) => n + d.orders, 0)).toBe(4);
    });
  });

  describe("GET /admin/orders", () => {
    const list = async (query: string) =>
      adminOrderListResponseSchema.parse(
        (await get(`orders?q=${encodeURIComponent(email)}&${query}`).expect(200)).body,
      );
    const names = (items: { id: string }[]) =>
      items.map((o) => Object.keys(orders).find((k) => orders[k] === o.id));

    it("★ lists every order newest first, found by email or number", async () => {
      const all = await list("limit=100");
      expect(all.pageInfo.totalItems).toBe(7);
      expect(names(all.items).slice(0, 3)).toEqual(
        expect.arrayContaining(["today", "authorised", "justAfterMidnight"]),
      );
      expect(all.items.at(-1)!.id).toBe(orders.fortyDaysAgo);
      const number = testOrderNumber(orders.refunded!);
      const byNumber = adminOrderListResponseSchema.parse(
        (await get(`orders?q=${number.toLowerCase()}`).expect(200)).body,
      );
      expect(byNumber.items.map((o) => o.id)).toEqual([orders.refunded]);
    });

    it("filters by status and by Berlin calendar day", async () => {
      expect((await list("status=PAID&limit=100")).pageInfo.totalItems).toBe(4);
      const firstOfJuly = await list("from=2399-07-01&to=2399-07-01&limit=100");
      expect(names(firstOfJuly.items).sort()).toEqual(
        ["authorised", "justAfterMidnight", "today"].sort(),
      );
    });

    it("★ updatedSince: placed after it, or moved to another status after it", async () => {
      const since = hoursAgo(2).toISOString();
      const changed = await list(`updatedSince=${encodeURIComponent(since)}&limit=100`);
      expect(names(changed.items).sort()).toEqual(["authorised", "today", "twentyDaysAgo"].sort());
    });

    it("pages without repeating or skipping", async () => {
      const pages = [
        await list("limit=3&page=1"),
        await list("limit=3&page=2"),
        await list("limit=3&page=3"),
      ];
      const ids = pages.flatMap((p) => p.items.map((o) => o.id));
      expect(new Set(ids).size).toBe(7);
      expect(pages[0]!.pageInfo).toMatchObject({ totalItems: 7, totalPages: 3 });
    });
  });

  describe("GET /admin/orders/:id", () => {
    it("returns any order in full", async () => {
      const res = await get(`orders/${orders.today}`).expect(200);
      expect(orderSchema.parse(res.body)).toMatchObject({ id: orders.today, status: "PAID" });
    });

    it("is a 404 for an unknown id and for something that isn't an id", async () => {
      await get(`orders/${randomUUID()}`).expect(404);
      await get("orders/not-an-id").expect(404);
    });
  });

  describe("GET /admin/books", () => {
    const list = async (query: string) =>
      adminBookListResponseSchema.parse((await get(`books?${query}`).expect(200)).body);

    it("includes inactive books, filtered by `active`", async () => {
      const all = await list(`q=${tag}`);
      expect(all.items.map((b) => [b.id, b.isActive]).sort()).toEqual(
        [
          [book, true],
          [oldBook, false],
        ].sort(),
      );
      expect((await list(`q=${tag}&active=false`)).items.map((b) => b.id)).toEqual([oldBook]);
      expect((await list(`q=${tag}&active=true`)).items.map((b) => b.id)).toEqual([book]);
    });

    it("finds a book by its ISBN, with or without dashes", async () => {
      const dashed = `${isbn.slice(0, 3)}-${isbn.slice(3)}`;
      expect((await list(`q=${dashed}`)).items.map((b) => b.id)).toEqual([book]);
    });
  });

  describe("GET /admin/inventory", () => {
    /** Every row, page by page (the list isn't filterable by title). */
    const everyRow = async (query: string) => {
      const rows = [];
      for (let page = 1; ; page++) {
        const res = inventoryResponseSchema.parse(
          (await get(`inventory?${query}&limit=100&page=${page}`).expect(200)).body,
        );
        rows.push(...res.items);
        if (page >= res.pageInfo.totalPages) return rows;
      }
    };

    it("★ shows copies held by authorised orders, lowest stock first", async () => {
      const rows = await everyRow("lowStockOnly=false");
      const mine = rows.find((r) => r.id === book);
      expect(mine).toMatchObject({ stock: 2, lowStockThreshold: 5, reserved: 3, isbn });
      const stocks = rows.map((r) => r.stock);
      expect(stocks).toEqual([...stocks].sort((a, b) => a - b));
    });

    it("lowStockOnly: active books at or below their threshold", async () => {
      const rows = await everyRow("lowStockOnly=true");
      expect(rows.some((r) => r.id === book)).toBe(true);
      expect(rows.some((r) => r.id === oldBook)).toBe(false); // inactive, not sold
      for (const row of rows) expect(row.stock).toBeLessThanOrEqual(row.lowStockThreshold);
    });
  });

  describe("GET /admin/customers", () => {
    const list = async (q: string) =>
      customerListResponseSchema.parse(
        (await get(`customers?q=${encodeURIComponent(q)}`).expect(200)).body,
      );

    it("★ customers by lifetime value; refunds don't count, admins aren't customers", async () => {
      const { items } = await list(tag);
      expect(items.map((c) => c.id)).toEqual([customer, quietCustomer]);
      expect(items[0]).toMatchObject({
        orderCount: 3,
        lifetimeValueCents: 5000,
        lastOrderNumber: testOrderNumber(orders.today!),
      });
      expect(items[1]).toMatchObject({
        orderCount: 0,
        lifetimeValueCents: 0,
        lastOrderNumber: null,
      });
    });

    it("treats % and _ in the search box as text, not wildcards", async () => {
      expect((await list(`${tag}%`)).items).toEqual([]);
      expect((await list(`Reader_${tag}`)).items).toEqual([]);
    });
  });
});
