import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import type { MockInstance } from "vitest";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { CollectionsService } from "../src/modules/products/collections/collections.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { collectionRequests } from "./collection-requests.fixture.js";
import { seedTestData } from "./collections-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let service: CollectionsService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const adminId = randomUUID();
  const works = [randomUUID(), randomUUID()];
  const books: { id: string; slug: string }[] = [];
  const collectionIds: string[] = [];
  let signedIn: { id: string; role: "CUSTOMER" | "ADMIN" } | null = null;
  let invalidate: MockInstance<CacheInvalidationService["invalidate"]>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => signedIn));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    service = app.get(CollectionsService);
    // Spied, not stubbed: the writes still clear Redis, so no test shelf outlives the run.
    invalidate = vi.spyOn(app.get(CacheInvalidationService), "invalidate");
    // Redis connects lazily, and the first check only starts connecting: open it now, as
    // any request would in a running API, so the first write's invalidation reaches it.
    await request(app.getHttpServer()).get("/api/v1/collections").expect(200);
    await seedTestData(prisma, { genreId, tag, works, adminId, books });
  }, 60_000);

  beforeEach(() => {
    invalidate.mockClear();
    signedIn = { id: adminId, role: "ADMIN" };
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.collection.deleteMany({ where: { id: { in: collectionIds } } });
      await prisma.product.deleteMany({ where: { id: { in: books.map((b) => b.id) } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.user.deleteMany({ where: { id: adminId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const { input, create } = collectionRequests(api, tag, books, collectionIds);

  return {
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    adminId,
    input,
    create,
    books,
    get invalidate() {
      return invalidate;
    },
    tag,
    get prisma() {
      return prisma;
    },
    get service() {
      return service;
    },
  };
}
