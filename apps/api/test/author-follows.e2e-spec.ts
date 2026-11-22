import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { followedAuthorsSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { NewBookNoticesService } from "../src/modules/inventory/new-book-notices.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

const MAILPIT = "http://localhost:8025/api/v1";

/**
 * ★ Following authors and new-book notices (CHECKLIST 25.5): the routes over HTTP, the
 * one-time claim against Postgres, and the whole path through Redis and the worker into
 * Mailpit.
 */
describe("author follows (database, Redis, Mailpit)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let notices: NewBookNoticesService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const users = Array.from({ length: 4 }, () => randomUUID());
  const author = { id: randomUUID(), slug: `follow-${tag}`, name: `Followed ${tag}` };
  const other = { id: randomUUID(), slug: `follow-${tag}-other`, name: `Other ${tag}` };
  const books: string[] = [];
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    notices = app.get(NewBookNoticesService);
    await prisma.genre.create({ data: { id: genreId, slug: `follow-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.author.createMany({ data: [author, other] });
    for (const [i, id] of users.entries()) {
      await prisma.user.create({
        data: { id, email: `follow-${tag}-${i}@example.test`, name: `Reader ${i}` },
      });
    }
  }, 60_000);

  afterEach(() => {
    signedInUser = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.author.deleteMany({ where: { id: { in: [author.id, other.id] } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`subject:"${tag}"`)}`, {
      method: "DELETE",
    });
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  /** A new edition (not yet announced), credited to `credits` in order. */
  const newBook = async (
    stock: number,
    credits: { authorId: string; role: "AUTHOR" | "TRANSLATOR" }[],
    isActive = true,
  ) => {
    const id = randomUUID();
    books.push(id);
    await prisma.product.create({
      data: {
        id,
        slug: `follow-${tag}-${books.length}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `New ${tag} ${books.length}`,
        authorNames: "Test",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 200,
        publishedYear: 2026,
        priceCents: 1800,
        stock,
        isActive,
        authors: { create: credits.map((c, position) => ({ ...c, position })) },
      },
    });
    return id;
  };
  const followAll = (authorId: string, who: string[]) =>
    prisma.authorFollow.createMany({ data: who.map((userId) => ({ userId, authorId })) });
  const announcedAt = async (id: string) =>
    (await prisma.product.findUniqueOrThrow({ where: { id }, select: { announcedAt: true } }))
      .announcedAt;

  it("needs a signed-in reader", async () => {
    await api().get(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().get("/api/v1/account/following").expect(401);
  });

  it("follows once however often asked, lists it, and unfollows", async () => {
    signedInUser = users[0]!;
    await newBook(0, [{ authorId: author.id, role: "AUTHOR" }]); // sold out still counts
    const status = async () =>
      (await api().get(`/api/v1/authors/${author.slug}/follow`).expect(200)).body as unknown;
    expect(await status()).toEqual({ following: false });
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(204);
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(204);
    expect(await status()).toEqual({ following: true });
    const list = followedAuthorsSchema.parse(
      (await api().get("/api/v1/account/following").expect(200)).body,
    );
    expect(list.items).toEqual([
      {
        followedAt: expect.any(String) as unknown,
        author: { slug: author.slug, name: author.name, photo: null },
        bookCount: 1,
      },
    ]);
    // Only the reader's own follows count.
    signedInUser = users[1]!;
    expect(await status()).toEqual({ following: false });
    signedInUser = users[0]!;
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(204);
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(204);
    expect(await status()).toEqual({ following: false });
    await api().post(`/api/v1/authors/no-such-author-${tag}/follow`).expect(404);
  });

  it("★ tells each follower of its authors once, when a new book is first buyable", async () => {
    await followAll(author.id, [users[0]!, users[1]!]);
    await followAll(other.id, [users[1]!, users[2]!]);
    try {
      // users[2] follows only the translator here: no email for a translation credit.
      const id = await newBook(0, [
        { authorId: author.id, role: "AUTHOR" },
        { authorId: other.id, role: "TRANSLATOR" },
      ]);
      expect(await notices.announce([id])).toBe(0); // sold out: not new yet
      expect(await announcedAt(id)).toBeNull();

      await prisma.product.update({ where: { id }, data: { stock: 3 } });
      expect(await notices.announce([id])).toBe(2);
      expect(await announcedAt(id)).not.toBeNull();
      expect(await notices.announce([id])).toBe(0); // once

      // A withdrawn book waits until it's back in the shop.
      const hidden = await newBook(2, [{ authorId: author.id, role: "AUTHOR" }], false);
      expect(await notices.announce([hidden])).toBe(0);
      expect(await announcedAt(hidden)).toBeNull();
    } finally {
      await prisma.authorFollow.deleteMany({ where: { userId: { in: users } } });
    }
  });

  it("★ concurrent checks announce a book once", async () => {
    await followAll(author.id, users);
    try {
      const id = await newBook(1, [{ authorId: author.id, role: "AUTHOR" }]);
      const counts = await Promise.all(Array.from({ length: 6 }, () => notices.announce([id])));
      expect(counts.reduce((a, b) => a + b, 0)).toBe(users.length);
    } finally {
      await prisma.authorFollow.deleteMany({ where: { userId: { in: users } } });
    }
  });

  it("leaves the book unannounced when the emails can't be queued", async () => {
    const id = await newBook(1, [{ authorId: author.id, role: "AUTHOR" }]);
    const spy = vi
      .spyOn(app.get(EmailQueue), "enqueueNewBook")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(notices.announce([id])).rejects.toThrow("Redis unreachable");
    expect(await announcedAt(id)).toBeNull();
    spy.mockRestore();
    // The hourly sweep tries again.
    expect(await notices.sweep()).toBeGreaterThanOrEqual(0);
    expect(await announcedAt(id)).not.toBeNull();
  });

  it("composes the email when sent: nothing once unfollowed or sold out again", async () => {
    const id = await newBook(2, [
      { authorId: other.id, role: "AUTHOR" },
      { authorId: author.id, role: "AUTHOR" },
    ]);
    await followAll(author.id, [users[3]!]);
    await followAll(other.id, [users[3]!]);
    try {
      const message = await notices.noticeEmail({ userId: users[3]!, productId: id });
      expect(message?.subject).toBe(
        `New from ${other.name} and ${author.name}: New ${tag} ${books.length}`,
      );
      expect(message?.idempotencyKey).toBe(`new-book/${id}/${users[3]}`);
      await prisma.authorFollow.deleteMany({ where: { userId: users[3]! } });
      expect(await notices.noticeEmail({ userId: users[3]!, productId: id })).toBeNull();
      await followAll(author.id, [users[3]!]);
      await prisma.product.update({ where: { id }, data: { stock: 0 } });
      expect(await notices.noticeEmail({ userId: users[3]!, productId: id })).toBeNull();
    } finally {
      await prisma.authorFollow.deleteMany({ where: { userId: users[3]! } });
    }
  });

  it("★ all the way: a new book's stock check reaches the follower's inbox", async () => {
    app.get(InventoryJobs).start();
    app.get(EmailJobs).start();
    const reader = users[2]!;
    await followAll(author.id, [reader]);
    try {
      const id = await newBook(4, [{ authorId: author.id, role: "AUTHOR" }]);
      const slug = `follow-${tag}-${books.length}`;
      await app.get(InventoryQueue).enqueueStockCheck([id]);

      const title = `New ${tag} ${books.length}`;
      const to = `follow-${tag}-2@example.test`;
      const query = encodeURIComponent(`to:"${to}" subject:"${title}"`);
      let mail: { Subject: string; HTML: string } | null = null;
      for (let i = 0; i < 60 && !mail; i++) {
        const res = await fetch(`${MAILPIT}/search?query=${query}`);
        const { messages } = (await res.json()) as { messages: { ID: string }[] };
        if (messages[0]) {
          mail = (await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as {
            Subject: string;
            HTML: string;
          };
        } else await new Promise((r) => setTimeout(r, 250));
      }
      expect(mail?.Subject).toBe(`New from ${author.name}: ${title}`);
      expect(mail!.HTML).toContain(`http://localhost:3000/book/${slug}`);
      expect(mail!.HTML).toContain("http://localhost:3000/account/following");
    } finally {
      await prisma.authorFollow.deleteMany({ where: { userId: reader } });
    }
  });
});
