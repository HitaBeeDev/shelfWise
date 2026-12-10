import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { NewBookNoticesService } from "../src/modules/inventory/new-book-notices.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { authorFollowBooks } from "./author-follow-books.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

const MAILPIT = "http://localhost:8025/api/v1";

export function setup() {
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
  const { newBook, followAll, announcedAt } = authorFollowBooks(
    () => prisma,
    books,
    tag,
    workId,
    genreId,
  );

  return {
    api,
    author,
    set signedInUser(value: typeof signedInUser) {
      signedInUser = value;
    },
    users,
    newBook,
    tag,
    followAll,
    other,
    get notices() {
      return notices;
    },
    announcedAt,
    get prisma() {
      return prisma;
    },
    get app() {
      return app;
    },
    books,
  };
}
