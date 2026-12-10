import { buildBookDocument, contentHash } from "../src/embeddings/book-document.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    authorId,
    authorName,
    works,
    books,
    ids,
    embeddings,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    authorId: `${string}-${string}-${string}-${string}-${string}`;
    authorName: string;
    works: `${string}-${string}-${string}-${string}-${string}`[];
    books: {
      readonly germanCheap: {
        readonly work: 0;
        readonly title: `Frostnacht ${string}`;
        readonly language: "de";
        readonly price: 1200;
        readonly desc: "Ein Mord im verschneiten Bergdorf.";
      };
      readonly germanPricey: {
        readonly work: 1;
        readonly title: `Eisherz ${string}`;
        readonly language: "de";
        readonly price: 2400;
        readonly desc: "Eine Kommissarin ermittelt im Winter.";
      };
      readonly english: {
        readonly work: 2;
        readonly title: `Snowbound ${string}`;
        readonly language: "en";
        readonly price: 1100;
        readonly desc: "A detective in a snowed-in village.";
      };
    };
    ids: Record<"germanCheap" | "germanPricey" | "english", string>;
    embeddings: EmbeddingService;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `search-${tag}`, name: "Test" } });
  await prisma.author.create({ data: { id: authorId, slug: `qelvin-${tag}`, name: authorName } });
  await prisma.work.createMany({ data: works.map((id) => ({ id, title: "W" })) });
  for (const [name, b] of Object.entries(books) as [
    keyof typeof books,
    (typeof books)[keyof typeof books],
  ][]) {
    await prisma.product.create({
      data: {
        id: ids[name],
        slug: `search-${tag}-${name.toLowerCase()}`,
        isbn: testIsbn(),
        workId: works[b.work]!,
        genreId,
        title: b.title,
        authorNames: authorName,
        description: b.desc,
        publisher: "Test",
        format: "PAPERBACK",
        language: b.language,
        pages: 250,
        publishedYear: 2015,
        priceCents: b.price,
        stock: 3,
        authors: { create: { authorId, position: 0 } },
      },
    });
    const document = buildBookDocument({
      title: b.title,
      authorNames: authorName,
      tags: [],
      description: b.desc,
    });
    const [vector] = await embeddings.embed([document]);
    // Upsert: the embedding worker (another test file) may have embedded it already.
    await upsertEmbedding(prisma, {
      productId: ids[name],
      vector: vector!,
      model: embeddings.model,
      contentHash: contentHash(document),
    });
  }
}
