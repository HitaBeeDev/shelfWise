import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { VectorSearchService } from "../src/modules/search/vector-search.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./vector-search-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let search: VectorSearchService;
  let model: string;
  const key = `vec-${randomUUID().slice(0, 8)}`;
  const genreId = randomUUID();
  const workId = randomUUID();
  /** 60 books right next to the query but over budget, 3 far away but in budget, 1 old model. */
  const near = Array.from({ length: 60 }, () => randomUUID());
  const far = Array.from({ length: 3 }, () => randomUUID());
  const oldModel = randomUUID();
  const all = [...near, ...far, oldModel];

  /** Unit vector mostly along axis `main`, tilted toward axis 1 by `tilt`. */
  const vec = (main: number, tilt: number) => {
    const v = Array.from({ length: 384 }, () => 0);
    v[main] = Math.cos(tilt);
    v[1] = (v[1] ?? 0) + Math.sin(tilt);
    return v;
  };
  const query = vec(0, 0);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    search = app.get(VectorSearchService);
    model = app.get(EmbeddingService).model;
    await seedTestData(prisma, { genreId, key, workId, near, vec, model, far, oldModel });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: all } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  return {
    get search() {
      return search;
    },
    query,
    key,
    far,
    near,
  };
}
