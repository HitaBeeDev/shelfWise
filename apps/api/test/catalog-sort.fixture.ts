import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./catalog-sort-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `catalog-sort-${randomUUID()}`;
  const email = `${key}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const ids = { A: randomUUID(), B: randomUUID(), C: randomUUID(), D: randomUUID() };
  const authors = [
    { id: randomUUID(), name: "Berta Adler", book: ids.A },
    { id: randomUUID(), name: "Carl von Zeller", book: ids.B },
    { id: randomUUID(), name: "Dora Lux", book: ids.C },
  ];
  const editorId = randomUUID();
  const day = 86_400_000;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);

    await seedTestData(prisma, { genreId, key, workId, authors, editorId, ids, email, day });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.author.deleteMany({
        where: { id: { in: [...authors.map((a) => a.id), editorId] } },
      });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const letterOf = (id: string) => Object.entries(ids).find(([, v]) => v === id)?.[0];

  return {
    get app() {
      return app;
    },
    key,
    letterOf,
  };
}
