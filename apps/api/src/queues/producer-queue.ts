import { Queue } from "bullmq";

import type { Env } from "../config/env.js";
import { asQueue, InlineQueue } from "./inline-queue.js";
import { producerConnection, QUEUE_DEFAULTS, type QueueName } from "./queues.js";

/**
 * The queue a producer adds to: BullMQ (Redis, the worker processes it), or with
 * JOBS_INLINE an InlineQueue that runs the job in this process (the Vercel deployment).
 */
export function producerQueue<T>(name: QueueName, env: Pick<Env, "REDIS_URL" | "JOBS_INLINE">) {
  if (env.JOBS_INLINE) return asQueue<T>(new InlineQueue(name, QUEUE_DEFAULTS[name]));
  return new Queue<T>(name, {
    connection: producerConnection(env.REDIS_URL),
    defaultJobOptions: QUEUE_DEFAULTS[name],
  });
}
