import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { LowStockService } from "../src/modules/inventory/low-stock.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { lowStockBooks } from "./low-stock-books.fixture.js";

const MAILPIT = "http://localhost:8025/api/v1";

export function setup() {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let lowStock: LowStockService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const books: string[] = [];
  const published: { title: string; stock: number }[] = [];

  beforeAll(async () => {
    const env = loadConfig().env;
    const redisUrl = `${env.REDIS_URL.replace(/\/\d*$/, "")}/13`;
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig({ ...env, REDIS_URL: redisUrl }))
      .compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    lowStock = app.get(LowStockService);
    const events = app.get(AdminEvents);
    const publish = events.publish.bind(events);
    vi.spyOn(events, "publish").mockImplementation((event) => {
      if (event.name === "stock.low" && event.payload.title.includes(tag)) {
        published.push({ title: event.payload.title, stock: event.payload.stock });
      }
      return publish(event); // still validated against the shared schema
    });
    await prisma.genre.create({ data: { id: genreId, slug: `low-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
  }, 60_000);

  beforeEach(() => {
    published.length = 0;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`subject:"${tag}"`)}`, {
      method: "DELETE",
    });
    await app?.close();
  });

  const { bookWith, setStock, alertedAt } = lowStockBooks(
    () => prisma,
    books,
    tag,
    workId,
    genreId,
  );

  return {
    bookWith,
    get lowStock() {
      return lowStock;
    },
    setStock,
    alertedAt,
    published,
    tag,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
    books,
  };
}
