import type { INestApplicationContext } from "@nestjs/common";

import { EmbeddingJobs } from "./embeddings/embedding.jobs.js";
import { EmailJobs } from "./mail/email.jobs.js";
import { InventoryJobs } from "./modules/inventory/inventory.jobs.js";
import { PaymentJobs } from "./modules/payments/payment.jobs.js";
import { type InlineJob, registerInlineProcessor } from "./queues/inline-queue.js";
import { QUEUES } from "./queues/queues.js";
import { nextRun, type Sweep, SweepScheduler } from "./queues/sweeps.js";
import { allSweeps } from "./worker-app.js";

type Run = (job: never) => Promise<unknown>;
const runner = (run: Run) => (job: InlineJob) => run(job as never);

/** JOBS_INLINE: each queue's jobs run through the same `run` the worker calls. */
export function registerInlineJobs(app: INestApplicationContext): void {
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
}

/**
 * Without a worker's timers, sweeps run when they are due as traffic arrives (each
 * instance keeps its own last runs; every sweep is safe to run twice), plus once a day
 * from Vercel Cron for a site nobody visits. `all` runs every sweep now (the cron).
 */
export class ServerlessSweeps {
  private readonly lastRun = new Map<string, Date>();
  private readonly sweeps: Sweep[];
  private readonly scheduler: SweepScheduler;

  constructor(
    app: INestApplicationContext,
    private readonly startedAt = new Date(),
  ) {
    this.sweeps = allSweeps(app);
    this.scheduler = app.get(SweepScheduler);
  }

  async run({ all = false, now = new Date() }: { all?: boolean; now?: Date } = {}) {
    const due = this.sweeps.filter(
      (sweep) =>
        all ||
        nextRun(sweep.pattern, this.lastRun.get(sweep.name) ?? this.startedAt, sweep.tz) <= now,
    );
    for (const sweep of due) this.lastRun.set(sweep.name, now);
    for (const sweep of due) await this.scheduler.runNow(sweep);
    return due.map((sweep) => sweep.name);
  }
}
