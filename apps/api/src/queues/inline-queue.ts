import { Logger } from "@nestjs/common";
import { type DefaultJobOptions, type JobsOptions, type Queue, UnrecoverableError } from "bullmq";

import { inBackground } from "../common/background.js";
import type { QueueName } from "./queues.js";

export type InlineJob = { name: string; data: unknown };
export type InlineProcessor = (job: InlineJob) => Promise<unknown>;

const processors = new Map<QueueName, InlineProcessor>();
const running = new Set<string>();
const log = new Logger("InlineJobs");

/** Jobs live in memory only, so retries are quick: seconds, not BullMQ's minutes. */
const MAX_ATTEMPTS = 3;
const RETRY_MS = 1_000;
/** Longer delays (a gift card emailed on its date) can't be kept in memory. */
const MAX_DELAY_MS = 30_000;

/** inline-worker.ts registers each queue's `Jobs.run` once the app is up. */
export function registerInlineProcessor(queue: QueueName, run: InlineProcessor): void {
  processors.set(queue, run);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runJob(queue: QueueName, job: InlineJob, opts: JobsOptions): Promise<void> {
  const delay = opts.delay ?? 0;
  if (delay > MAX_DELAY_MS) {
    log.warn(`${queue}/${job.name} skipped: delayed ${Math.round(delay / 1000)} s`);
    return;
  }
  if (delay > 0) await sleep(delay);
  const run = processors.get(queue);
  if (!run) {
    log.error(`${queue}/${job.name} dropped: no processor registered`);
    return;
  }
  const attempts = Math.min(opts.attempts ?? 1, MAX_ATTEMPTS);
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await run(job);
      return;
    } catch (error) {
      const last = attempt === attempts || error instanceof UnrecoverableError;
      log[last ? "error" : "warn"](
        `${queue}/${job.name} failed (attempt ${attempt}/${attempts}): ${String(error)}`,
      );
      if (last) return;
      await sleep(RETRY_MS * 2 ** (attempt - 1));
    }
  }
}

/**
 * Stands in for a BullMQ Queue when JOBS_INLINE is set: a job runs in this process right
 * after the request, with a few quick retries, instead of waiting for a worker. A jobId
 * already running here isn't started twice, like BullMQ's deduplication. Only the methods
 * the producers use exist.
 */
export class InlineQueue {
  constructor(
    readonly name: QueueName,
    private readonly defaults: DefaultJobOptions,
  ) {}

  /** addWhenReachable's check: always reachable. */
  getBackend() {
    return { client: Promise.resolve({ status: "ready" }) };
  }

  add(name: string, data: unknown, opts: JobsOptions = {}): Promise<{ id: string }> {
    const options = { ...this.defaults, ...opts };
    const key = options.jobId ? `${this.name}:${options.jobId}` : undefined;
    if (key && running.has(key)) return Promise.resolve({ id: options.jobId! });
    if (key) running.add(key);
    inBackground(
      runJob(this.name, { name, data }, options).finally(() => key && running.delete(key)),
    );
    return Promise.resolve({ id: options.jobId ?? name });
  }

  addBulk(jobs: { name: string; data: unknown; opts?: JobsOptions }[]) {
    return Promise.all(jobs.map((job) => this.add(job.name, job.data, job.opts)));
  }

  close(): Promise<void> {
    return Promise.resolve();
  }
}

export const asQueue = <T>(queue: InlineQueue) => queue as unknown as Queue<T>;
