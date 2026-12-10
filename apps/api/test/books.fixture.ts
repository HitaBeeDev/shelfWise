import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { bookListResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { catalogBooks } from "./books-data.fixture.js";

export function setupBooks(cleanup?: (prisma: PrismaService) => Promise<void>) {
  const { seed, clear, ...books } = catalogBooks();
  const { key } = books;
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seed(prisma);
  });

  afterAll(async () => {
    if (prisma) {
      await cleanup?.(prisma);
      await clear(prisma);
    }
    await app?.close();
  });

  async function list(query: Record<string, string | number> = {}) {
    const response = await request(app.getHttpServer())
      .get("/api/v1/books")
      .query({ author: key, ...query })
      .expect(200);
    return bookListResponseSchema.parse(response.body);
  }

  return {
    ...books,
    list,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
  };
}

export type BooksFixture = ReturnType<typeof setupBooks>;
