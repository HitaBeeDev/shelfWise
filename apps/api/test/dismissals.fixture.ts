import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { PersonalShelves } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { seedTestData } from "./dismissals-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const reader = randomUUID();
  const works = [randomUUID(), randomUUID(), randomUUID()];
  const [en, de, other, third] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, works, en, de, other, third, reader });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: reader } });
      await prisma.product.deleteMany({ where: { id: { in: [en, de, other, third] } } });
      await prisma.work.deleteMany({ where: { id: { in: works } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const picked = async (query = "") => {
    const body = (await api().get(`/api/v1/personal/shelves${query}`).expect(200))
      .body as PersonalShelves;
    return (body.shelves.find((s) => s.kind === "PICKED_FOR_YOU")?.books ?? []).map(
      (b) => b.book.workId,
    );
  };
  const count = async () =>
    ((await api().get("/api/v1/account/dismissed").expect(200)).body as { count: number }).count;

  return {
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    en,
    reader,
    picked,
    works,
    de,
    count,
    other,
    third,
  };
}
