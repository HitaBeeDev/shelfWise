import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./search-did-you-mean-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `dym-${randomUUID().slice(0, 8)}`;
  const WORD = "zorquabe";
  const TYPO = "zroquabe"; // two letters swapped: one edit
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID()];
  const ids = [randomUUID(), randomUUID()];

  const search = async (q: string) => {
    const res = await request(app.getHttpServer()).get("/api/v1/search").query({ q }).expect(200);
    return searchResponseSchema.parse(res.body);
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, key, workIds, WORD, ids });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  return {
    search,
    TYPO,
    WORD,
    key,
    ids,
  };
}
