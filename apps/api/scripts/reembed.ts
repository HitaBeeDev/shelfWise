/**
 * ★ Bulk re-embed (CHECKLIST 15): queues an `embed-book` job for every book whose vector
 * is missing or out of date (text changed, or a different model), the same check as a
 * single admin edit. The worker does the embedding; this only queues, so it's quick and
 * safe to run against production (`EmbeddingsQueue.enqueueAll`).
 *
 *   pnpm embeddings:reembed      (from the repo root: builds the API first)
 *
 * When: after changing EMBEDDING_MODEL or what goes into a book's document, after a bulk
 * import, or if search finds books it shouldn't miss. Plain Node (type stripping) against
 * the compiled API in dist/, like search-eval.ts.
 */
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { EmbeddingsQueue } = await fromDist<typeof import("../src/queues/embeddings.queue.ts")>(
  "queues/embeddings.queue.js",
);

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
try {
  const started = Date.now();
  const { books, queued } = await app.get(EmbeddingsQueue).enqueueAll();
  console.log(
    `Checked ${books} books: ${queued} queued for embedding, ${books - queued} up to date ` +
      `(${Date.now() - started} ms). The worker embeds them; watch its log.`,
  );
} catch (error) {
  console.error("Re-embed failed:", error);
  process.exitCode = 1;
} finally {
  await app.close();
}
