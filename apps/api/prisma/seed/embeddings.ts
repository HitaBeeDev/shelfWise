/**
 * Book embeddings for the seed (CHECKLIST 8.2): computed **locally**, on the machine
 * running the seed, and written to product_embeddings with raw SQL (Prisma can't write
 * the vector type). The deployed API never bulk-embeds: it only embeds search queries and
 * single edited books, with the same buildBookDocument().
 *
 * Skips every product whose stored model and content hash still match, and doesn't even
 * load the model when nothing changed, so reruns stay fast.
 */
import { buildBookDocument, contentHash } from "../../src/embeddings/book-document.ts";
import {
  EMBEDDING_MODEL,
  EMBEDDING_MODEL_KEY,
  loadEmbedder,
} from "../../src/embeddings/embedding-model.ts";
import type { PrismaClient } from "../../src/generated/prisma/client.ts";

/** Texts per model call: big enough to be quick, small enough for modest RAM. */
const BATCH = 32;

export async function seedEmbeddings(
  prisma: PrismaClient,
): Promise<{ embedded: number; unchanged: number }> {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      title: true,
      subtitle: true,
      authorNames: true,
      tags: true,
      description: true,
    },
    orderBy: { isbn: "asc" },
  });
  const stored = new Map(
    (
      await prisma.$queryRaw<{ product_id: string; model: string; content_hash: string }[]>`
        SELECT product_id::text, model, content_hash FROM product_embeddings`
    ).map((row) => [row.product_id, row]),
  );

  const todo = products
    .map((product) => {
      const document = buildBookDocument(product);
      return { id: product.id, document, hash: contentHash(document) };
    })
    .filter(({ id, hash }) => {
      const current = stored.get(id);
      return current?.model !== EMBEDDING_MODEL_KEY || current.content_hash !== hash;
    });
  if (todo.length === 0) return { embedded: 0, unchanged: products.length };

  const embed = await loadEmbedder();
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const vectors = await embed(batch.map((item) => item.document));
    for (const [j, item] of batch.entries()) {
      const vector = vectors[j]!;
      if (vector.length !== EMBEDDING_MODEL.dimensions) {
        throw new Error(`Expected ${EMBEDDING_MODEL.dimensions} dimensions, got ${vector.length}`);
      }
      const literal = `[${vector.join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO product_embeddings (product_id, embedding, model, content_hash, updated_at)
        VALUES (${item.id}::uuid, ${literal}::vector, ${EMBEDDING_MODEL_KEY}, ${item.hash}, now())
        ON CONFLICT (product_id) DO UPDATE
        SET embedding = EXCLUDED.embedding, model = EXCLUDED.model,
            content_hash = EXCLUDED.content_hash, updated_at = now()`;
    }
    // One updating line in a terminal; nothing per batch in logs (CI, docker).
    if (process.stdout.isTTY) {
      process.stdout.write(`  embeddings ${Math.min(i + BATCH, todo.length)}/${todo.length}\r`);
    }
  }
  if (process.stdout.isTTY) process.stdout.write("\n");
  return { embedded: todo.length, unchanged: products.length - todo.length };
}
