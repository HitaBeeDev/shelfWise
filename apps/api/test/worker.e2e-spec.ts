import type { INestApplicationContext } from "@nestjs/common";
import { Queue } from "bullmq";

import { PAYMENTS_QUEUE } from "../src/queues/payments.queue.js";
import { LEGACY_SCHEDULERS, QUEUES } from "../src/queues/queues.js";
import {
  createWorkerContext,
  removeLegacySchedulers,
  startProcessors,
  WORKER_QUEUES,
} from "../src/worker-app.js";

/*
 * Its own Redis database (6): the processors started here are real, and on the shared
 * database they took other files' jobs while those ran in parallel (capture-queue's
 * capture went to this worker's unfaked Stripe). Set before anything reads the config:
 * createWorkerContext() validates the env when it boots.
 */
process.env.REDIS_URL = `${(process.env.REDIS_URL ?? "redis://localhost:6379").replace(/\/\d*$/, "")}/6`;

/**
 * ★ The worker process boots (CHECKLIST 15): the API's modules as an application
 * context, every processor connected to Redis, no HTTP server; and it lets go of Redis
 * on close (deploys send SIGTERM). Needs the local Redis, like the other queue tests.
 */
describe("worker process (Redis)", () => {
  let app: INestApplicationContext | undefined;
  const queues = WORKER_QUEUES.map(
    (name) => new Queue(name, { connection: { url: process.env.REDIS_URL! } }),
  );
  /** Workers connected to a queue (BullMQ names their Redis clients). */
  const workers = async (queue: Queue) => (await queue.getWorkers()).length;
  /** BullMQ connects in the background: wait (up to 5 s) until the counts are `expected`. */
  const counts = async (expected: number[]) => {
    let now: number[] = [];
    for (let i = 0; i < 50; i++) {
      now = await Promise.all(queues.map(workers));
      if (now.every((n, j) => n === expected[j])) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    return now;
  };

  afterAll(async () => {
    await app?.close();
    await Promise.all(queues.map((q) => q.close()));
  });

  it("starts every processor, without any HTTP server, and stops them on close", async () => {
    const before = await Promise.all(queues.map(workers));
    app = await createWorkerContext();
    await startProcessors(app);

    expect(WORKER_QUEUES).toEqual([
      PAYMENTS_QUEUE,
      QUEUES.email,
      QUEUES.inventory,
      QUEUES.embeddings,
    ]);
    // One more worker on each queue than before (a dev worker may be running too).
    const started = before.map((n) => n + 1);
    expect(await counts(started)).toEqual(started);
    // An application context: there is no HTTP server to listen with.
    expect("getHttpServer" in app).toBe(false);
    expect("listen" in app).toBe(false);

    await app.close();
    app = undefined;
    expect(await counts(before)).toEqual(before);
  }, 60_000);

  it("★ removes the old BullMQ schedulers and their delayed runs (they made workers poll every 10 s)", async () => {
    const url = process.env.REDIS_URL!;
    const [queueName, scheduler] = LEGACY_SCHEDULERS[1]!;
    const queue = new Queue(queueName, { connection: { url } });
    try {
      await queue.upsertJobScheduler(scheduler, { pattern: "30 3 * * *" }, { name: scheduler });
      expect(await queue.getJobSchedulersCount()).toBeGreaterThanOrEqual(1);
      expect(await removeLegacySchedulers(url)).toBeGreaterThanOrEqual(1);
      expect((await queue.getJobSchedulers()).map((s) => s.key)).not.toContain(scheduler);
      const delayed = await queue.getDelayed();
      expect(delayed.filter((j) => j.repeatJobKey === scheduler)).toEqual([]);
      expect(await removeLegacySchedulers(url)).toBe(0); // idempotent
    } finally {
      await queue.close();
    }
  });
});
