import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SPECIAL_ORDER_OPEN_LIMIT } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { SpecialOrdersService } from "../src/modules/orders/special-orders.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

const MAILPIT = "http://localhost:8025/api/v1";

/**
 * ★ Special orders (CHECKLIST 25.1): the customer's routes and the admin's answers over
 * HTTP, the database CHECKs, and an answer all the way through Redis into Mailpit.
 */
describe("special orders (database, Redis, Mailpit)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let service: SpecialOrdersService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const adminId = randomUUID();
  const users = Array.from({ length: 3 }, () => randomUUID());
  const books: string[] = [];
  let signedIn: { id: string; role: "CUSTOMER" | "ADMIN" } | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => signedIn));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    service = app.get(SpecialOrdersService);
    await prisma.genre.create({ data: { id: genreId, slug: `so-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({
      data: { id: adminId, email: `so-${tag}-admin@example.test`, name: "Staff", role: "ADMIN" },
    });
    for (const [i, id] of users.entries()) {
      await prisma.user.create({
        data: { id, email: `so-${tag}-${i}@example.test`, name: `Reader ${i}` },
      });
    }
  }, 60_000);

  afterEach(() => {
    signedIn = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.specialOrderRequest.deleteMany({ where: { userId: { in: users } } });
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.user.deleteMany({ where: { id: { in: [...users, adminId] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"so-${tag}"`)}`, {
      method: "DELETE",
    });
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const as = (i: number) => (signedIn = { id: users[i]!, role: "CUSTOMER" });
  const asAdmin = () => (signedIn = { id: adminId, role: "ADMIN" });
  const ask = (body: Record<string, unknown>) =>
    api()
      .post("/api/v1/special-orders")
      .send({ author: "", isbn: "", format: "ANY", note: "", ...body });
  const addBook = async (isActive = true) => {
    const id = randomUUID();
    books.push(id);
    const isbn = testIsbn();
    const slug = `so-${tag}-${books.length}`;
    await prisma.product.create({
      data: {
        id,
        slug,
        isbn,
        workId,
        genreId,
        title: `Found ${tag} ${books.length}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "HARDCOVER",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 2400,
        stock: 2,
        isActive,
      },
    });
    return { id, slug, isbn };
  };

  it("needs a signed-in customer, and staff for the admin routes", async () => {
    await api().get("/api/v1/special-orders").expect(401);
    await ask({ title: "Anything" }).expect(401);
    await api().delete(`/api/v1/special-orders/${randomUUID()}`).expect(401);
    as(0);
    await api().get("/api/v1/admin/special-orders").expect(403);
    await api()
      .patch(`/api/v1/admin/special-orders/${randomUUID()}`)
      .send({ status: "OPEN" })
      .expect(403);
  });

  it("stores a tidied request (ISBN-10 → 13, blanks → null) and lists only the asker's", async () => {
    as(0);
    const res = await ask({
      title: "  Der Vorleser ",
      author: " Bernhard Schlink ",
      isbn: "3-257-22953-4",
      format: "PAPERBACK",
      note: "  The diogenes edition, please.\nThanks!  ",
    }).expect(201);
    expect(res.body).toMatchObject({
      title: "Der Vorleser",
      author: "Bernhard Schlink",
      isbn: "9783257229530",
      format: "PAPERBACK",
      note: "The diogenes edition, please.\nThanks!",
      status: "OPEN",
      staffNote: null,
      book: null,
      answeredAt: null,
    });
    const bare = await ask({ title: "Only a title" }).expect(201);
    expect(bare.body).toMatchObject({ author: null, isbn: null, format: null, note: null });

    const mine = await api().get("/api/v1/special-orders").expect(200);
    expect((mine.body as { items: { title: string }[] }).items.map((i) => i.title)).toEqual([
      "Only a title",
      "Der Vorleser",
    ]);
    as(1);
    expect((await api().get("/api/v1/special-orders").expect(200)).body).toEqual({ items: [] });
  });

  it("refuses bad input with field errors", async () => {
    as(0);
    const res = await ask({ title: " ", isbn: "123", note: "x".repeat(501) }).expect(400);
    const { fieldErrors } = (res.body as { details: { fieldErrors: Record<string, string[]> } })
      .details;
    expect(Object.keys(fieldErrors).sort()).toEqual(["isbn", "note", "title"]);
    await ask({ title: "Bell", note: "ding\u0007" }).expect(400);
  });

  it(`caps open requests at ${SPECIAL_ORDER_OPEN_LIMIT}; answered ones don't count`, async () => {
    as(2);
    for (let i = 0; i < SPECIAL_ORDER_OPEN_LIMIT; i++)
      await ask({ title: `Book ${i}` }).expect(201);
    const res = await ask({ title: "One more" }).expect(409);
    expect((res.body as { message: string }).message).toContain("open requests");
    const first = await prisma.specialOrderRequest.findFirstOrThrow({
      where: { userId: users[2]! },
      select: { id: true },
    });
    asAdmin();
    await api()
      .patch(`/api/v1/admin/special-orders/${first.id}`)
      .send({ status: "UNAVAILABLE", staffNote: "Not printed any more." })
      .expect(200);
    as(2);
    await ask({ title: "One more" }).expect(201);
    await prisma.specialOrderRequest.deleteMany({ where: { userId: users[2]! } });
  });

  it("removes only the customer's own request; again is fine", async () => {
    as(0);
    const { id } = (await ask({ title: "To remove" }).expect(201)).body as { id: string };
    as(1);
    await api().delete(`/api/v1/special-orders/${id}`).expect(404);
    as(0);
    await api().delete(`/api/v1/special-orders/${id}`).expect(204);
    await api().delete(`/api/v1/special-orders/${id}`).expect(204);
    await api().delete("/api/v1/special-orders/not-a-uuid").expect(404);
    expect(await prisma.specialOrderRequest.count({ where: { id } })).toBe(0);
  });

  it("★ staff answer: available links the catalog book by ISBN, unavailable needs a reason, open undoes", async () => {
    as(1);
    const { id } = (await ask({ title: "Wanted" }).expect(201)).body as { id: string };
    const path = `/api/v1/admin/special-orders/${id}`;
    asAdmin();

    const list = await api().get("/api/v1/admin/special-orders?status=OPEN&limit=100").expect(200);
    const row = (list.body as { items: { id: string; customer: { email: string } }[] }).items.find(
      (r) => r.id === id,
    );
    expect(row?.customer.email).toBe(`so-${tag}-1@example.test`);

    // Not in the catalog (or withdrawn): a field error on the ISBN.
    const withdrawn = await addBook(false);
    const missing = await api()
      .patch(path)
      .send({ status: "AVAILABLE", isbn: withdrawn.isbn, staffNote: "" })
      .expect(400);
    expect(
      (missing.body as { details: { fieldErrors: Record<string, string[]> } }).details.fieldErrors
        .isbn,
    ).toBeDefined();
    await api().patch(path).send({ status: "UNAVAILABLE", staffNote: "  " }).expect(400);

    const book = await addBook();
    const available = await api()
      .patch(path)
      .send({ status: "AVAILABLE", isbn: book.isbn, staffNote: " Arrived today. " })
      .expect(200);
    expect(available.body).toMatchObject({
      status: "AVAILABLE",
      staffNote: "Arrived today.",
      book: { slug: book.slug },
    });
    expect((available.body as { answeredAt: string | null }).answeredAt).not.toBeNull();

    as(1);
    const mine = (await api().get("/api/v1/special-orders").expect(200)).body as {
      items: { id: string; book: { slug: string } | null }[];
    };
    expect(mine.items.find((i) => i.id === id)?.book?.slug).toBe(book.slug);

    asAdmin();
    const reopened = await api().patch(path).send({ status: "OPEN" }).expect(200);
    expect(reopened.body).toMatchObject({
      status: "OPEN",
      staffNote: null,
      book: null,
      answeredAt: null,
    });
    await api()
      .patch(`/api/v1/admin/special-orders/${randomUUID()}`)
      .send({ status: "OPEN" })
      .expect(404);
  });

  it("the database refuses what the API never writes", async () => {
    const book = await addBook();
    const bad = [
      { title: "" },
      { title: "T", isbn: "123" },
      { title: "T", productId: book.id }, // a book on an open request
      { title: "T", status: "AVAILABLE" as const }, // an answer without its time
    ];
    for (const data of bad) {
      await expect(
        prisma.specialOrderRequest.create({ data: { userId: users[0]!, ...data } }),
      ).rejects.toThrow();
    }
  });

  it("a replaced answer's email is skipped", async () => {
    as(1);
    const { id } = (await ask({ title: "Changed mind" }).expect(201)).body as { id: string };
    const answered = await service.answer(id, { status: "UNAVAILABLE", staffNote: "No." });
    await service.answer(id, { status: "OPEN" });
    expect(
      await service.answerEmail({ specialOrderId: id, answeredAt: answered.answeredAt! }),
    ).toBeNull();
  });

  it("keeps the answer when the email can't be queued", async () => {
    as(1);
    const { id } = (await ask({ title: "Redis down" }).expect(201)).body as { id: string };
    const spy = vi
      .spyOn(app.get(EmailQueue), "enqueueSpecialOrderAnswer")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    const answered = await service.answer(id, { status: "UNAVAILABLE", staffNote: "Sorry." });
    expect(answered.status).toBe("UNAVAILABLE");
    spy.mockRestore();
  });

  it("★ all the way: an answer reaches the customer's inbox", async () => {
    app.get(EmailJobs).start();
    as(0);
    const book = await addBook();
    const { id } = (await ask({ title: `Inbox ${tag}` }).expect(201)).body as { id: string };
    asAdmin();
    await api()
      .patch(`/api/v1/admin/special-orders/${id}`)
      .send({ status: "AVAILABLE", isbn: book.isbn, staffNote: "" })
      .expect(200);

    const title = `Found ${tag} ${books.length}`;
    const query = encodeURIComponent(`to:"so-${tag}-0@example.test" subject:"${title}"`);
    let found: { Subject: string }[] = [];
    for (let i = 0; i < 50 && found.length === 0; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const res = await fetch(`${MAILPIT}/search?query=${query}`);
      found = ((await res.json()) as { messages: { Subject: string }[] }).messages;
    }
    expect(found.map((m) => m.Subject)).toEqual([`Ready to order: ${title}`]);
  }, 20_000);
});
