import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../../config/config.module.js";
import {
  CAPTURE_PAYMENT_JOB,
  type CapturePaymentJob,
  EXPIRE_PENDING_ORDERS_JOB,
  FLAG_STUCK_CAPTURES_JOB,
  PAYMENTS_QUEUE,
  PAYMENTS_SCHEDULES,
  REQUEUE_CAPTURES_JOB,
} from "../../queues/payments.queue.js";
import { workerOptions } from "../../queues/queues.js";
import type { Sweep } from "../../queues/sweeps.js";
import { type CaptureRequeueRun, CaptureRequeueService } from "./capture-requeue.service.js";
import { type CaptureWatchRun, CaptureWatchService } from "./capture-watch.service.js";
import { type ExpiryRun, OrderExpiryService } from "./order-expiry.service.js";
import { type CaptureOutcome, PaymentCapture } from "./payment-capture.service.js";

type PaymentsJob = Pick<Job<Partial<CapturePaymentJob>>, "name" | "data">;

/** The payments queue's worker: captures, plus the order-expiry and capture sweeps. */
@Injectable()
export class PaymentJobs implements OnModuleDestroy {
  private readonly log = new Logger("PaymentJobs");
  private worker: Worker<Partial<CapturePaymentJob>> | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly captures: PaymentCapture,
    private readonly expiry: OrderExpiryService,
    private readonly captureWatch: CaptureWatchService,
    private readonly requeue: CaptureRequeueService,
  ) {}

  async run(
    job: PaymentsJob,
  ): Promise<CaptureOutcome | ExpiryRun | CaptureWatchRun | CaptureRequeueRun> {
    if (job.name === EXPIRE_PENDING_ORDERS_JOB) return this.expiry.expireAbandoned();
    if (job.name === FLAG_STUCK_CAPTURES_JOB) return this.captureWatch.flagStuck();
    if (job.name === REQUEUE_CAPTURES_JOB) return this.requeue.requeueMissing();
    if (job.name !== CAPTURE_PAYMENT_JOB || !job.data.orderId) {
      throw new UnrecoverableError(`Unknown payments job: ${job.name}`);
    }
    return this.captures.capture(job.data.orderId);
  }

  sweeps(): Sweep[] {
    return [
      {
        name: EXPIRE_PENDING_ORDERS_JOB,
        pattern: PAYMENTS_SCHEDULES[EXPIRE_PENDING_ORDERS_JOB],
        run: () => this.expiry.expireAbandoned(),
      },
      {
        name: FLAG_STUCK_CAPTURES_JOB,
        pattern: PAYMENTS_SCHEDULES[FLAG_STUCK_CAPTURES_JOB],
        run: () => this.captureWatch.flagStuck(),
      },
      {
        name: REQUEUE_CAPTURES_JOB,
        pattern: PAYMENTS_SCHEDULES[REQUEUE_CAPTURES_JOB],
        run: () => this.requeue.requeueMissing(),
      },
    ];
  }

  /** Worker process only. */
  start(): void {
    this.worker = new Worker<Partial<CapturePaymentJob>>(PAYMENTS_QUEUE, (job) => this.run(job), {
      ...workerOptions(this.config.env.REDIS_URL),
      concurrency: 5,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "job"} ${job?.data.orderId ?? ""} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${PAYMENTS_QUEUE}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
