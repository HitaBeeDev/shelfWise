import type { Prisma, PrismaClient } from "../generated/prisma/client.js";

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Writes a book's vector with the model key and the hash of the text it came from, in
 * one statement (raw SQL: Prisma can't write the `vector` type). The one writer of
 * product_embeddings, shared by the seed and the embedding worker (CHECKLIST 15).
 */
export async function upsertEmbedding(
  db: Db,
  row: { productId: string; vector: readonly number[]; model: string; contentHash: string },
): Promise<void> {
  const literal = `[${row.vector.join(",")}]`;
  await db.$executeRaw`
    INSERT INTO product_embeddings (product_id, embedding, model, content_hash, updated_at)
    VALUES (${row.productId}::uuid, ${literal}::vector, ${row.model}, ${row.contentHash}, now())
    ON CONFLICT (product_id) DO UPDATE
    SET embedding = EXCLUDED.embedding, model = EXCLUDED.model,
        content_hash = EXCLUDED.content_hash, updated_at = now()`;
}
