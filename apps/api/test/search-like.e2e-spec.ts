import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { QueryVectorService } from "../src/modules/search/query-vector.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** "like X" title lookup against Postgres: pg_trgm `<%`, active books, current model only. */
describe("like X lookup (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vectors: QueryVectorService;
  let model: string;
  const key = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const ids = { hobbit: randomUUID(), inactive: randomUUID(), oldModel: randomUUID() };
  // A German edition known by its work's original title, a title that merely contains a
  // short word, and a book whose whole title is a short word (per run, so unique).
  const translatedWorkId = randomUUID();
  const extra = { translated: randomUUID(), containsShort: randomUUID(), short: randomUUID() };
  const shortTitle = `Q${key.slice(0, 2)}`;
  const shortWord = `W${key.slice(2, 4)}`;
  /** Its own random token: shares no trigram with any edition title of this run. */
  const workToken = randomUUID()
    .replace(/[^a-f]/g, "")
    .slice(0, 6);
  const unit = (i: number) =>
    `[${Array.from({ length: 384 }, (_, j) => (j === i ? 1 : 0)).join(",")}]`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    vectors = app.get(QueryVectorService);
    model = app.get(EmbeddingService).model;
    await prisma.genre.create({ data: { id: genreId, slug: `like-${key}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "Test" } });
    const titles = {
      hobbit: `Zqx${key} The Hobbit`,
      inactive: `Zqx${key} The Silmarillion`,
      oldModel: `Zqx${key} Farmer Giles`,
    };
    for (const [name, id] of Object.entries(ids) as [keyof typeof ids, string][]) {
      await prisma.product.create({
        data: {
          id,
          slug: `like-${key}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: titles[name],
          description: "Private like-X fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 300,
          publishedYear: 1937,
          priceCents: 1000,
          stock: 1,
          isActive: name !== "inactive",
        },
      });
      const vectorModel = name === "oldModel" ? "old/model" : model;
      await prisma.$executeRaw`
        INSERT INTO product_embeddings (product_id, embedding, model, content_hash, updated_at)
        VALUES (${id}::uuid, ${unit(name === "hobbit" ? 0 : 1)}::vector, ${vectorModel}, ${"0".repeat(64)}, now())
        ON CONFLICT (product_id) DO UPDATE
        SET embedding = EXCLUDED.embedding, model = EXCLUDED.model,
            content_hash = EXCLUDED.content_hash, updated_at = now()`;
    }
    // The original title shares no word with the edition's: only the work title can match.
    await prisma.work.create({ data: { id: translatedWorkId, title: `Dune${workToken}` } });
    const more: [keyof typeof extra, string, string][] = [
      ["translated", `Zqx${key} Der Wüstenplanet`, translatedWorkId],
      ["containsShort", `Zqx${key} All the Light ${shortWord} Cannot See`, workId],
      ["short", shortTitle, workId],
    ];
    for (const [name, title, work] of more) {
      const id = extra[name];
      await prisma.product.create({
        data: {
          id,
          slug: `like-${key}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId: work,
          genreId,
          title,
          description: "Private like-X fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 300,
          publishedYear: 1965,
          priceCents: 1000,
          stock: 1,
        },
      });
      await prisma.$executeRaw`
        INSERT INTO product_embeddings (product_id, embedding, model, content_hash, updated_at)
        VALUES (${id}::uuid, ${unit(2)}::vector, ${model}, ${"0".repeat(64)}, now())`;
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({
        where: { id: { in: [...Object.values(ids), ...Object.values(extra)] } },
      });
      await prisma.work.deleteMany({ where: { id: { in: [workId, translatedWorkId] } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("finds a typo'd title and returns its stored vector and work", async () => {
    const found = await vectors.findLikeBook(`Zqx${key} The Hobit`);
    expect(found?.book).toMatchObject({ id: ids.hobbit, workId });
    expect(found?.embedding[0]).toBeCloseTo(1, 6);
    const query = await vectors.build({ likeText: `Zqx${key} Hobbit`, semanticText: "" });
    expect(query.excludeWorkIds).toContain(workId);
    expect(query.vector?.[0]).toBeCloseTo(1, 6);
  });

  it.each([
    ["an inactive book", "The Silmarillion"],
    ["a book whose vector is from an old model", "Farmer Giles"],
  ])("never resolves to %s", async (_why, title) => {
    expect(await vectors.findLikeBook(`Zqx${key} ${title}`)).toBeNull();
  });

  it("★ finds a translated edition by its work's original title (like Dune → Der Wüstenplanet)", async () => {
    const found = await vectors.findLikeBook(`Dune${workToken}`);
    expect(found?.book).toMatchObject({
      id: extra.translated,
      title: `Zqx${key} Der Wüstenplanet`,
    });
  });

  it("★ matches a short title only exactly, never as a word inside a longer one", async () => {
    expect((await vectors.findLikeBook(shortTitle))?.book.id).toBe(extra.short);
    expect((await vectors.findLikeBook(shortTitle.toLowerCase()))?.book.id).toBe(extra.short);
    expect(await vectors.findLikeBook(shortWord)).toBeNull(); // only inside "All the Light … Cannot See"
    // A trailing full stop on the title (the German "Es.") doesn't stop an exact match.
    await prisma.product.update({ where: { id: extra.short }, data: { title: `${shortTitle}.` } });
    expect((await vectors.findLikeBook(shortTitle))?.book.id).toBe(extra.short);
  });
});
