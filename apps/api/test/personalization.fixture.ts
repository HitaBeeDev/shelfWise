import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Personalization, PersonalShelves } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./personalization-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID()];
  const productIds = [randomUUID(), randomUUID()];
  const reader = randomUUID();

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workIds, productIds, reader });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: reader } });
      await prisma.product.deleteMany({ where: { id: { in: productIds } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const kinds = async () =>
    ((await api().get("/api/v1/personal/shelves").expect(200)).body as PersonalShelves).shelves.map(
      (s) => s.kind,
    );
  const set = async (enabled: boolean) =>
    (await api().patch("/api/v1/account/personalization").send({ enabled }).expect(200))
      .body as Personalization;

  return {
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    kinds,
    set,
    get prisma() {
      return prisma;
    },
    reader,
  };
}
