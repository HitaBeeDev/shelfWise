import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { LowStockService } from "../src/modules/inventory/low-stock.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";

const MAILPIT = "http://localhost:8025/api/v1";
const ADMIN = "admin@shelfwise.test";

/**
 * ★ Low-stock alerts, one per crossing (CHECKLIST 15), against Postgres, Redis and
 * Mailpit. Other test files may share the database, so every check looks at this file's
 * books only.
 */
describe("low-stock alerts (database, Redis, Mailpit)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let lowStock: LowStockService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const books: string[] = [];
  const published: { title: string; stock: number }[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    lowStock = app.get(LowStockService);
    const events = app.get(AdminEvents);
    const publish = events.publish.bind(events);
    vi.spyOn(events, "publish").mockImplementation((event) => {
      if (event.name === "stock.low" && event.payload.title.includes(tag)) {
        published.push({ title: event.payload.title, stock: event.payload.stock });
      }
      return publish(event); // still validated against the shared schema
    });
    await prisma.genre.create({ data: { id: genreId, slug: `low-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
  }, 60_000);

  beforeEach(() => {
    published.length = 0;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`subject:"${tag}"`)}`, {
      method: "DELETE",
    });
    await app?.close();
  });

  /** A book with this stock and threshold, not alerted. */
  const bookWith = async (stock: number, threshold = 5, isActive = true) => {
    const id = randomUUID();
    books.push(id);
    await prisma.product.create({
      data: {
        id,
        slug: `low-${tag}-${books.length}`,
        isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
        workId,
        genreId,
        title: `Low ${tag} ${books.length}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock,
        lowStockThreshold: threshold,
        isActive,
      },
    });
    return id;
  };
  const setStock = (id: string, stock: number) =>
    prisma.product.update({ where: { id }, data: { stock }, select: { id: true } });
  const alertedAt = async (id: string) =>
    (await prisma.product.findUniqueOrThrow({ where: { id }, select: { lowStockAlertedAt: true } }))
      .lowStockAlertedAt;

  it("★ alerts when stock falls to the threshold, once for the whole crossing", async () => {
    const id = await bookWith(6);
    expect(await lowStock.check([id])).toEqual([]); // 6 > 5: nothing yet

    await setStock(id, 5); // a sale took it to the threshold
    const [alert] = await lowStock.check([id]);
    expect(alert).toMatchObject({ id, stock: 5, threshold: 5 });
    expect(await alertedAt(id)).toBeInstanceOf(Date);
    expect(published).toEqual([{ title: expect.stringContaining(tag) as string, stock: 5 }]);

    await setStock(id, 2); // further down: the same crossing
    expect(await lowStock.check([id])).toEqual([]);
    expect(await lowStock.check([id])).toEqual([]);
  });

  it("★ alerts once even when many checks run at the same moment", async () => {
    const id = await bookWith(1);
    const results = await Promise.all(Array.from({ length: 8 }, () => lowStock.check([id])));
    expect(results.flat()).toHaveLength(1);
  });

  it("re-arms when stock goes back above the threshold, and alerts on the next crossing", async () => {
    const id = await bookWith(3);
    expect(await lowStock.check([id])).toHaveLength(1);
    await setStock(id, 12); // restocked
    expect(await lowStock.check([id])).toEqual([]);
    expect(await alertedAt(id)).toBeNull();
    await setStock(id, 4); // sold down again
    expect(await lowStock.check([id])).toHaveLength(1);
  });

  it("never alerts for a deactivated book", async () => {
    const id = await bookWith(0, 5, false);
    expect(await lowStock.check([id])).toEqual([]);
    expect(await alertedAt(id)).toBeNull();
  });

  it("★ keeps the alert armed when the email can't be queued, and alerts on the retry", async () => {
    const id = await bookWith(2);
    const queue = app.get(EmailQueue);
    const spy = vi
      .spyOn(queue, "enqueueForProduct")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(lowStock.check([id])).rejects.toThrow("Redis unreachable");
    expect(await alertedAt(id)).toBeNull(); // the claim rolled back
    expect(await lowStock.check([id])).toHaveLength(1);
    spy.mockRestore();
  });

  it("the hourly sweep catches a book whose check was never queued", async () => {
    const id = await bookWith(1);
    const alerts = await lowStock.sweep();
    expect(alerts.map((a) => a.id)).toContain(id);
    const restocked = await bookWith(9);
    await prisma.product.update({
      where: { id: restocked },
      data: { lowStockAlertedAt: new Date() }, // alerted, then restocked without a check
    });
    await lowStock.sweep();
    expect(await alertedAt(restocked)).toBeNull();
  });

  it("★ all the way: a queued check reaches the admin's inbox", async () => {
    app
      .get(InventoryJobs)
      .start()
      .catch(() => undefined);
    app.get(EmailJobs).start();
    const id = await bookWith(0, 3);
    const title = `Low ${tag} ${books.length}`;
    await app.get(InventoryQueue).enqueueStockCheck([id]);

    type Mail = { Subject: string; To: { Address: string }[]; Text: string };
    let mail: Mail | null = null;
    for (let waited = 0; waited < 15_000 && !mail; waited += 250) {
      const res = await fetch(
        `${MAILPIT}/search?query=${encodeURIComponent(`subject:"${title}"`)}`,
      );
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages[0]) {
        mail = (await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as Mail;
      } else await new Promise((r) => setTimeout(r, 250));
    }
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Low stock: ${title} (sold out)`);
    expect(mail!.To.map((t) => t.Address)).toEqual([ADMIN]);
    expect(mail!.Text).toContain(`/admin/books/${id}`);
  });
});
