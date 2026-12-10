/**
 * Shared start for the search measurement scripts: quiet logs, the compiled API from
 * dist/, and the services they measure.
 */
import type { INestApplicationContext } from "@nestjs/common";

import { bootAppContext, fromDist } from "./dist.ts";

// Set on import, before any compiled module reads the environment.
process.env.LOG_LEVEL ??= "warn";

export { fromDist };

export async function bootEvalApp() {
  const app = await bootAppContext();
  const { PrismaService } = await fromDist<typeof import("../../src/prisma/prisma.service.ts")>(
    "prisma/prisma.service.js",
  );
  const { SearchRanker } = await fromDist<
    typeof import("../../src/modules/search/search-ranker.service.ts")
  >("modules/search/search-ranker.service.js");
  return { app, prisma: app.get(PrismaService), ranker: app.get(SearchRanker) };
}

/** Loads the embedding model up front so the first query's timing isn't the model's. */
export async function warmUpEmbeddings(app: INestApplicationContext) {
  const { EmbeddingService } = await fromDist<
    typeof import("../../src/embeddings/embedding.service.ts")
  >("embeddings/embedding.service.js");
  const embeddings = app.get(EmbeddingService);
  await embeddings.warmUp();
  return embeddings;
}
