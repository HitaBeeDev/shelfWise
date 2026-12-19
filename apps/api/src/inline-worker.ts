import type { INestApplicationContext } from "@nestjs/common";

import { EmbeddingJobs } from "./embeddings/embedding.jobs.js";
import { EmailJobs } from "./mail/email.jobs.js";
import { InventoryJobs } from "./modules/inventory/inventory.jobs.js";
import { PaymentJobs } from "./modules/payments/payment.jobs.js";
import { type InlineJob, registerInlineProcessor } from "./queues/inline-queue.js";
import { QUEUES } from "./queues/queues.js";
import { SweepScheduler } from "./queues/sweeps.js";
import { allSweeps } from "./worker-app.js";

type Run = (job: never) => Promise<unknown>;
const runner = (run: Run) => (job: InlineJob) => run(job as never);

/**
 * JOBS_INLINE: the worker's work inside the API process, for a host with a single free
 * service (render.yaml). Jobs go through the same `run` the worker calls, and the sweeps
 * run on the same timers.
 */
export function startInlineWorker(app: INestApplicationContext): void {
  registerInlineProcessor(
    QUEUES.payments,
    runner((job) => app.get(PaymentJobs).run(job)),
  );
  registerInlineProcessor(
    QUEUES.email,
    runner((job) => app.get(EmailJobs).run(job)),
  );
  registerInlineProcessor(
    QUEUES.inventory,
    runner((job) => app.get(InventoryJobs).run(job)),
  );
  registerInlineProcessor(
    QUEUES.embeddings,
    runner((job) => app.get(EmbeddingJobs).run(job)),
  );
  app.get(SweepScheduler).start(allSweeps(app));
}
