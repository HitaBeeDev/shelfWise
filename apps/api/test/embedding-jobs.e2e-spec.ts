import { embeddingBackfillCases } from "./embedding-backfill.cases.js";
import { setupEmbeddingJobs } from "./embedding-jobs.fixture.js";
import { embeddingProcessorCases } from "./embedding-processor.cases.js";
import { embeddingWorkerCases } from "./embedding-worker.cases.js";

/*
 * Its own Redis database (7), like worker.e2e (6): the bulk re-embed below queues every
 * stale book in the shared Postgres and then removes the jobs it added, and the last test
 * runs a real worker. On the shared Redis database both reached other files' jobs while
 * those ran in parallel (admin-catalog's new-book job was removed or consumed, and it saw
 * 0 jobs). Set before anything reads the config (AppModule validates the env on boot).
 */
process.env.REDIS_URL = `${(process.env.REDIS_URL ?? "redis://localhost:6379").replace(/\/\d*$/, "")}/7`;

describe("embedding jobs (database, Redis)", () => {
  const fixture = setupEmbeddingJobs();
  embeddingProcessorCases(fixture);
  embeddingBackfillCases(fixture);
});

embeddingWorkerCases();
