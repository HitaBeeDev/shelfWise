import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { QueryVectorService } from "../src/modules/search/query-vector.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./search-like-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vectors: QueryVectorService;
  let model: string;
  const key = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const ids = { hobbit: randomUUID(), inactive: randomUUID(), oldModel: randomUUID() };
  // A German edition known by its work's original title, a title that merely contains a
  // short word, and a book whose whole title is a short word (per run, so unique).
  const translatedWorkId = randomUUID();
  const extra = { translated: randomUUID(), containsShort: randomUUID(), short: randomUUID() };
  const shortTitle = `Q${key.slice(0, 2)}`;
  const shortWord = `W${key.slice(2, 4)}`;
  /** Its own random token: shares no trigram with any edition title of this run. */
  const workToken = randomUUID()
    .replace(/[^a-f]/g, "")
    .slice(0, 6);
  const unit = (i: number) =>
    `[${Array.from({ length: 384 }, (_, j) => (j === i ? 1 : 0)).join(",")}]`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    vectors = app.get(QueryVectorService);
    model = app.get(EmbeddingService).model;
    await seedTestData(prisma, {
      genreId,
      key,
      workId,
      ids,
      model,
      unit,
      translatedWorkId,
      workToken,
      extra,
      shortWord,
      shortTitle,
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({
        where: { id: { in: [...Object.values(ids), ...Object.values(extra)] } },
      });
      await prisma.work.deleteMany({ where: { id: { in: [workId, translatedWorkId] } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  return {
    get app() {
      return app;
    },
    key,
    ids,
    workId,
    get vectors() {
      return vectors;
    },
    workToken,
    extra,
    shortTitle,
    shortWord,
    get prisma() {
      return prisma;
    },
  };
}
