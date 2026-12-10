import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  input: {
    genreId: string;
    key: string;
    workId: string;
    ids: Record<"hobbit" | "inactive" | "oldModel", string>;
    model: string;
    unit: (axis: number) => string;
    translatedWorkId: string;
    workToken: string;
    extra: Record<"translated" | "containsShort" | "short", string>;
    shortWord: string;
    shortTitle: string;
  },
): Promise<void> {
  const {
    genreId,
    key,
    workId,
    ids,
    model,
    unit,
    translatedWorkId,
    workToken,
    extra,
    shortWord,
    shortTitle,
  } = input;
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
}
