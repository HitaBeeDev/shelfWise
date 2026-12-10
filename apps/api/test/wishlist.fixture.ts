import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { wishlistListSchema, wishlistsSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { signedInAs } from "./setup/sign-in.js";
import { seedTestData } from "./wishlist-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const [reader, other] = [randomUUID(), randomUUID()];
  const [paperback, hardcover, withdrawn, german] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ];
  const books = [paperback, hardcover, withdrawn, german];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seedTestData(prisma, { genreId, tag, workId, books, german, withdrawn, reader, other });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: { in: [reader, other] } } });
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const lists = async () =>
    wishlistsSchema.parse((await api().get("/api/v1/account/wishlists").expect(200)).body).lists;
  const main = async () => (await lists()).find((l) => l.isDefault)!;
  const heart = (productId: string) => api().post("/api/v1/account/wishlist").send({ productId });
  const create = async (name: string) =>
    wishlistListSchema.parse(
      (await api().post("/api/v1/account/wishlists").send({ name }).expect(201)).body,
    );
  const itemsPath = (listId: string) => `/api/v1/account/wishlists/${listId}/items`;
  const clear = () => prisma.wishlist.deleteMany({ where: { userId: { in: [reader, other] } } });

  afterEach(clear);

  return {
    get signedIn() {
      return signedIn;
    },
    set signedIn(value: typeof signedIn) {
      signedIn = value;
    },
    api,
    heart,
    paperback,
    reader,
    withdrawn,
    lists,
    hardcover,
    other,
    get prisma() {
      return prisma;
    },
    main,
    create,
    itemsPath,
    german,
  };
}
