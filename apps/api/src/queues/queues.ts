import type { DefaultJobOptions, Queue } from "bullmq";

/**
 * The only place queues are declared (queues.spec.ts). Processors run in the worker only.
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
 * About 2 hours of retries in all, far inside the ~7-day card authorisation. After that
 * the capture watch flags the order to the admin.
 */
export const CAPTURE_RETRY = {
  attempts: 8,
  backoff: { type: "exponential", delay: 30_000 },
} as const;

const KEEP = { removeOnComplete: 1_000, removeOnFail: false } as const;

/**
 */
export const QUEUE_DEFAULTS: Record<QueueName, DefaultJobOptions> = {
  // A mail server hiccup can last minutes.
  email: { attempts: 6, backoff: { type: "exponential", delay: 60_000 }, ...KEEP },
  inventory: { attempts: 5, backoff: { type: "exponential", delay: 10_000 }, ...KEEP },
  embeddings: { attempts: 5, backoff: { type: "exponential", delay: 10_000 }, ...KEEP },
  maintenance: { attempts: 5, backoff: { type: "exponential", delay: 60_000 }, ...KEEP },
  payments: { ...CAPTURE_RETRY, ...KEEP },
};

/** Opens lazily, so the API boots while Redis is down. */
export const producerConnection = (redisUrl: string) => ({ url: redisUrl });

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
 * A BullMQ producer otherwise waits for its connection forever, hanging the request and
 * any transaction around it. The connection is checked before adding, so a job can't be
 * queued later behind the caller's back after its transaction rolled back. Every producer
 * goes through this (queues.spec.ts).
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

/** Workers block on Redis, so no per-request retry cap. */
export const workerConnection = (redisUrl: string) => ({
  url: redisUrl,
  maxRetriesPerRequest: null,
});

/**
 * Tuned for Upstash's free tier (500 000 commands a month). An idle worker blocks for 5
 * minutes instead of 5 s; a new job still wakes it at once. A job lost in a crash is
 * picked up again within ~5 minutes.
 */
export const WORKER_POLLING = { drainDelay: 300, stalledInterval: 300_000 } as const;

export const workerOptions = (redisUrl: string) => ({
  connection: workerConnection(redisUrl),
  ...WORKER_POLLING,
});

/**
 * Removed on worker start: left in Redis they'd keep the worker polling every 10 s.
 */
export const LEGACY_SCHEDULERS: readonly [queue: QueueName, scheduler: string][] = [
  ["maintenance", "purge-search-logs"],
  ["maintenance", "purge-guest-carts"],
  ["payments", "expire-pending-orders"],
  ["payments", "flag-stuck-captures"],
  ["inventory", "sweep-low-stock"],
];
