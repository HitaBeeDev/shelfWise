import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { berlinDate } from "../src/common/berlin-days.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { clearTestData, seedTestData } from "./bookshelf-data.fixture.js";
import { bookshelfRequests } from "./bookshelf-requests.fixture.js";
import { testIsbn } from "./setup/isbn.js";
import { startApi } from "./setup/start-api.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const [workId, otherWorkId] = [randomUUID(), randomUUID()];
  const [reader, other] = [randomUUID(), randomUUID()];
  const [paperback, hardcover, otherBook, withdrawn] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ];
  const isbns = [testIsbn(), testIsbn(), testIsbn(), testIsbn()];
  const books = [paperback, hardcover, otherBook, withdrawn];
  const today = berlinDate(new Date());
  const year = Number(today.slice(0, 4));

  beforeAll(async () => {
    app = await startApi(() => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null));
    prisma = app.get(PrismaService);
    await seedTestData(prisma, {
      genreId,
      tag,
      workId,
      otherWorkId,
      books,
      isbns,
      otherBook,
      hardcover,
      withdrawn,
      reader,
      other,
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) await clearTestData(prisma, [reader, other], books, [workId, otherWorkId], genreId);
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });
  afterEach(async () => {
    await prisma.shelfEntry.deleteMany({ where: { userId: { in: [reader, other] } } });
    await prisma.readingGoal.deleteMany({ where: { userId: { in: [reader, other] } } });
    await prisma.order.deleteMany({ where: { userId: { in: [reader, other] } } });
  });

  const api = () => request(app.getHttpServer());
  const { path, shelf, add, patch, bookInfo, buy } = bookshelfRequests(
    api,
    () => prisma,
    reader,
    tag,
  );

  return {
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    path,
    paperback,
    reader,
    withdrawn,
    add,
    other,
    shelf,
    patch,
    buy,
    otherBook,
    bookInfo,
    hardcover,
    year,
    get prisma() {
      return prisma;
    },
    tag,
    today,
    isbns,
  };
}
