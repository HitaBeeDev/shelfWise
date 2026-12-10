import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { personalShelfWorkIds, personalShelvesBooks } from "./personal-shelves-books.fixture.js";
import { seedTestData } from "./personal-shelves-data.fixture.js";
import { clearTestData } from "./personal-shelves-reader-data.fixture.js";
import { personalShelvesRequests } from "./personal-shelves-requests.fixture.js";
import { startApi } from "./setup/start-api.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);

  const parentGenreId = randomUUID();
  const genreId = randomUUID();
  const seriesId = randomUUID();
  const authorA = randomUUID();
  const authorC = randomUUID();
  const reader = randomUUID();
  const newcomer = randomUUID();
  const orderId = randomUUID();
  const work = personalShelfWorkIds();
  const book: Record<string, string> = {};

  const cleanup = {
    orderId,
    userIds: [reader, newcomer],
    book,
    work,
    seriesId,
    authorIds: [authorA, authorC],
    genreId,
    parentGenreId,
  };

  beforeAll(async () => {
    app = await startApi(() => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null));
    prisma = app.get(PrismaService);
    const model = app.get(EmbeddingService).model;
    const { addBook, vec } = personalShelvesBooks(prisma, book, tag, genreId, model);

    await seedTestData(prisma, {
      parentGenreId,
      tag,
      genreId,
      seriesId,
      authorA,
      authorC,
      work,
      addBook,
      vec,
      reader,
      newcomer,
      orderId,
      book,
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) await clearTestData(prisma, cleanup);
    await app?.close();
  });

  beforeEach(() => {
    signedIn = null;
  });

  const api = () => request(app.getHttpServer());
  const { shelves, summary } = personalShelvesRequests(api, book);

  return {
    shelves,
    book,
    summary,
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    reader,
    api,
    tag,
    get prisma() {
      return prisma;
    },
    newcomer,
    genreId,
    parentGenreId,
    work,
  };
}
