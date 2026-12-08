import type { Prisma, PrismaClient } from "../generated/prisma/client.js";

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Raw SQL because Prisma can't write the `vector` type. The only writer of
 * product_embeddings.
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
