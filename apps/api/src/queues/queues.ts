import type { DefaultJobOptions, Queue } from "bullmq";

/**
 * ★ Every BullMQ queue, in one place (CHECKLIST 15). Producers (API and worker) and
 * processors (worker only, `worker-app.ts`) take their name, Redis connection and retry
 * policy from here; `queues.spec.ts` fails on a queue declared anywhere else.
 *
 * - `email`: transactional emails (order confirmation, shipped, sold out, admin alerts).
 *   Processor: Phase 15 email worker.
 * - `inventory`: stock work after a sale or restock (low-stock alerts, back-in-stock
 *   notices). Producer and processor come with those Phase 15 items.
 * - `embeddings`: re-embed a book after its text changed (CHECKLIST 11). Processor: Phase 15.
 * - `maintenance`: nightly retention purges (search logs, guest carts).
 * - `payments`: captures, order expiry and stuck-capture alerts (CHECKLIST 14.2 / 14.3).
 */
export const QUEUES = {
  email: "email",
  inventory: "inventory",
  embeddings: "embeddings",
  maintenance: "maintenance",
  payments: "payments",
} as const;
export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

/**
 * ★ Capture retries (CHECKLIST 14.2): 8 attempts, 30 s doubling each time (30 s, 1 min,
 * 2 min … ~1 h), about 2 hours in all, far inside the ~7-day card authorisation. A job
 * that still fails is kept for inspection, and the capture watch (CHECKLIST 14.3) flags
 * the order to the admin.
 */
export const CAPTURE_RETRY = {
  attempts: 8,
  backoff: { type: "exponential", delay: 30_000 },
} as const;

/** Failed jobs stay for inspection; completed ones are trimmed to the last 1 000. */
const KEEP = { removeOnComplete: 1_000, removeOnFail: false } as const;

/**
 * Retry policy per queue (CHECKLIST 15: exponential backoff, failed jobs kept). Repeatable
 * jobs (maintenance, the payments sweeps) set their own options on their schedule.
 */
export const QUEUE_DEFAULTS: Record<QueueName, DefaultJobOptions> = {
  // A mail server hiccup can last minutes: 1 min doubling, 6 tries (~1 h).
  email: { attempts: 6, backoff: { type: "exponential", delay: 60_000 }, ...KEEP },
  inventory: { attempts: 5, backoff: { type: "exponential", delay: 10_000 }, ...KEEP },
  embeddings: { attempts: 5, backoff: { type: "exponential", delay: 10_000 }, ...KEEP },
  maintenance: { attempts: 5, backoff: { type: "exponential", delay: 60_000 }, ...KEEP },
  payments: { ...CAPTURE_RETRY, ...KEEP },
};

/** A producer's connection. Opens lazily, so the API boots while Redis is down. */
export const producerConnection = (redisUrl: string) => ({ url: redisUrl });

/** How long a producer waits for Redis before giving up on queueing a job. */
export const PRODUCER_TIMEOUT_MS = 2_000;

export class QueueUnavailableError extends Error {
  constructor(queue: string) {
    super(`Redis unavailable, job not queued on ${queue}`);
    this.name = "QueueUnavailableError";
  }
}

function within<T>(promise: Promise<T>, ms: number, onTimeout: () => Error): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(onTimeout()), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * ★ Queue a job, or throw within PRODUCER_TIMEOUT_MS when Redis is down (CHECKLIST 16).
 * A BullMQ producer otherwise waits for its connection forever: a webhook or an admin
 * request hung with it, and so did any database transaction around it. Every producer
 * call goes through here (`queues.spec.ts` checks it).
 *
 * The connection is checked *before* adding: when Redis is down the job is never handed
 * to BullMQ, so it can't be queued later behind the caller's back (after its
 * transaction rolled back). Callers already handle the throw: they log it, roll back, or
 * leave it to a sweep.
 */
export async function addWhenReachable<T>(
  queue: Pick<Queue, "name" | "getBackend">,
  add: () => Promise<T>,
): Promise<T> {
  const unavailable = () => new QueueUnavailableError(queue.name);
  const client = await within(queue.getBackend().client, PRODUCER_TIMEOUT_MS, unavailable);
  if (client.status !== "ready") throw unavailable();
  return within(add(), PRODUCER_TIMEOUT_MS, unavailable);
}

/** A processor's connection: workers block on Redis, BullMQ needs no per-request retry cap. */
export const workerConnection = (redisUrl: string) => ({
  url: redisUrl,
  maxRetriesPerRequest: null,
});

/**
 * ★ Polling, tuned for Upstash's free tier (500 000 commands a month, CHECKLIST 15).
 *
 * - `drainDelay` 300 s: an idle worker blocks (BZPOPMIN) for 5 min instead of 5 s before
 *   asking again. A new job still starts at once: adding a job wakes the blocked worker.
 * - `stalledInterval` 5 min instead of 30 s: how often a worker checks for jobs whose
 *   worker died mid-job. A job lost in a crash or deploy is picked up again within ~5 min.
 *
 * Measured idle on the local Redis (top-level commands): ~100/min with BullMQ's defaults
 * and job schedulers, see SweepScheduler for the other half of the fix.
 */
export const WORKER_POLLING = { drainDelay: 300, stalledInterval: 300_000 } as const;

/** Every processor's options: its connection and the polling above. */
export const workerOptions = (redisUrl: string) => ({
  connection: workerConnection(redisUrl),
  ...WORKER_POLLING,
});

/**
 * The BullMQ job schedulers the sweeps used before they moved to timers (SweepScheduler).
 * The worker removes them on start, with their delayed next run: left in Redis they would
 * keep the queue's worker polling every 10 s.
 */
export const LEGACY_SCHEDULERS: readonly [queue: QueueName, scheduler: string][] = [
  ["maintenance", "purge-search-logs"],
  ["maintenance", "purge-guest-carts"],
  ["payments", "expire-pending-orders"],
  ["payments", "flag-stuck-captures"],
  ["inventory", "sweep-low-stock"],
];
