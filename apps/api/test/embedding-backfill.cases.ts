import { Queue } from "bullmq";

import { EmbeddingsQueue, embedJobId } from "../src/queues/embeddings.queue.js";
import { QUEUES } from "../src/queues/queues.js";
import type { EmbeddingJobsFixture } from "./embedding-jobs.fixture.js";

export function embeddingBackfillCases(fixture: EmbeddingJobsFixture) {
  const { book, currentHash } = fixture;

  it("★ the bulk re-embed queues exactly the books without a current vector", async () => {
    const raw = new Queue(QUEUES.embeddings, { connection: { url: process.env.REDIS_URL! } });
    try {
      const fresh = await book();
      const current = await book();
      await fixture.jobs.embed(current);
      const before = new Set((await raw.getJobs(["waiting", "prioritized"])).map((j) => j.id));
      const { books: checked, queued } = await fixture.app.get(EmbeddingsQueue).enqueueAll(50);
      // The bulk run also queued other test files' stale books (Postgres is shared): remove
      // those at once, or the real-model worker below would overwrite their hand-made test
      // vectors mid-test. Only this file's queue (its own Redis database) is touched.
      const added = (await raw.getJobs(["waiting", "prioritized"])).filter(
        (j) => !before.has(j.id) && (j.data as { productId: string }).productId !== fresh,
      );
      await Promise.all(added.map((j) => j.remove()));
      expect(checked).toBeGreaterThanOrEqual(2);
      expect(queued).toBeGreaterThanOrEqual(1);
      expect(await raw.getJob(embedJobId(fresh, await currentHash(fresh)))).toBeDefined();
      expect(await raw.getJob(embedJobId(current, await currentHash(current)))).toBeUndefined();
      await raw.remove(embedJobId(fresh, await currentHash(fresh)));
    } finally {
      await raw.close();
    }
  });
}
