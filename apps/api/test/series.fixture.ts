import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./series-data.fixture.js";
import { seriesOrderData } from "./series-order-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const slug = `series-${tag}`;
  const seriesId = randomUUID();
  const genreId = randomUUID();
  const userId = randomUUID();
  const email = `series-${tag}@example.test`;
  // key → [position, reading, covers, active]
  const works = {
    one: [1, 3, [], true],
    two: [2, 4, [], false],
    three: [3, 5, [], true],
    five: [5, 1, [], true],
    box: [null, null, [1, 2, 3], true],
    guide: [null, null, [], true],
  } as const;
  type Key = keyof typeof works;
  const workIds = Object.fromEntries(Object.keys(works).map((k) => [k, randomUUID()])) as Record<
    Key,
    string
  >;
  const bookIds = Object.fromEntries(Object.keys(works).map((k) => [k, randomUUID()])) as Record<
    Key,
    string
  >;
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, {
      genreId,
      slug,
      seriesId,
      tag,
      userId,
      email,
      works,
      workIds,
      bookIds,
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(bookIds) } } });
      await prisma.work.deleteMany({ where: { id: { in: Object.values(workIds) } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  afterEach(() => {
    signedInUser = null;
  });

  const api = () => request(app.getHttpServer());
  const { order } = seriesOrderData(() => prisma, userId, email, bookIds);

  return {
    api,
    slug,
    tag,
    bookIds,
    workIds,
    get signedInUser() {
      return signedInUser;
    },
    set signedInUser(value: typeof signedInUser) {
      signedInUser = value;
    },
    userId,
    order,
  };
}
