import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, Queue, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../../config/config.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import {
  CAPTURE_PAYMENT_JOB,
  type CapturePaymentJob,
  EXPIRE_PENDING_ORDERS_JOB,
  FLAG_STUCK_CAPTURES_JOB,
  PAYMENTS_QUEUE,
  PAYMENTS_SCHEDULES,
} from "../../queues/payments.queue.js";
import { type CaptureWatchRun, CaptureWatchService } from "./capture-watch.service.js";
import { type ExpiryRun, OrderExpiryService } from "./order-expiry.service.js";
import { CaptureImpossibleError, PaymentGateway } from "./payment-gateway.js";

export type CaptureOutcome = "captured" | "already-captured" | `skipped: ${string}`;
/** A `payments` job: a capture (with its order) or the expiry sweep (no data). */
type PaymentsJob = Pick<Job<Partial<CapturePaymentJob>>, "name" | "data">;

/** Statuses that mean the money was taken already: nothing left to capture. */
const ALREADY_PAID = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * ★ The capture job (CHECKLIST 14.2): processor of the `payments` queue, started by the
 * worker process (src/worker.ts), never by the API.
 *
 * Captures only an AUTHORIZED order (stock reserved by the authorisation webhook), with
 * the PaymentIntent stored on the order and the idempotency key `capture:{orderId}`, so a
 * retried or duplicated job never takes the money twice. The order becomes PAID through
 * Stripe's `payment_intent.succeeded` webhook, not here: the webhook stays the one
 * source of truth.
 *
 * The same queue runs two repeatable sweeps (CHECKLIST 14.3), scheduled in `start()`: the
 * expiry of abandoned PENDING orders (`OrderExpiryService`) and the admin alert for
 * AUTHORIZED orders that are still not captured (`CaptureWatchService`).
 *
 * Errors: a payment that can never be captured (cancelled, authorisation expired) stops
 * the job (`UnrecoverableError`, logged for the admin); anything else (network, Stripe
 * down) is thrown and BullMQ retries with backoff (CAPTURE_RETRY).
 */
@Injectable()
export class PaymentJobs implements OnModuleDestroy {
  private readonly log = new Logger("PaymentJobs");
  private worker: Worker<Partial<CapturePaymentJob>> | undefined;
  private scheduler: Queue | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly expiry: OrderExpiryService,
    private readonly captureWatch: CaptureWatchService,
  ) {}

  async capture(orderId: string): Promise<CaptureOutcome> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, stripePaymentIntentId: true },
    });
    if (!order) throw new UnrecoverableError(`No order ${orderId} to capture`);
    if (ALREADY_PAID.has(order.status)) return "already-captured";
    if (order.status !== "AUTHORIZED" || !order.stripePaymentIntentId) {
      // Never take money for an order whose stock isn't reserved (PENDING) or that was
      // cancelled or expired meanwhile.
      this.log.warn(`Order ${orderId} is ${order.status}: not captured`);
      return `skipped: ${order.status}`;
    }
    try {
      const result = await this.gateway.capture(order.stripePaymentIntentId, orderId);
      this.log.log(`Order ${orderId}: ${result}`);
      return result;
    } catch (error) {
      if (error instanceof CaptureImpossibleError) {
        this.log.error(`Order ${orderId} can't be captured (${error.status}): needs the admin`);
        throw new UnrecoverableError(error.message);
      }
      throw error;
    }
  }

  /** Runs one job by name (the worker calls it; tests too). */
  async run(job: PaymentsJob): Promise<CaptureOutcome | ExpiryRun | CaptureWatchRun> {
    if (job.name === EXPIRE_PENDING_ORDERS_JOB) return this.expiry.expireAbandoned();
    if (job.name === FLAG_STUCK_CAPTURES_JOB) return this.captureWatch.flagStuck();
    if (job.name !== CAPTURE_PAYMENT_JOB || !job.data.orderId) {
      throw new UnrecoverableError(`Unknown payments job: ${job.name}`);
    }
    return this.capture(job.data.orderId);
  }

  /** Schedules the sweeps and starts processing the `payments` queue (worker only). */
  async start(): Promise<void> {
    // Workers block on Redis: BullMQ needs maxRetriesPerRequest: null for them.
    const connection = { url: this.config.env.REDIS_URL, maxRetriesPerRequest: null };
    // Idempotent: every worker start updates the one schedule instead of adding another.
    // No retries: a failed run is simply the next run.
    this.scheduler = new Queue(PAYMENTS_QUEUE, { connection });
    for (const [name, pattern] of Object.entries(PAYMENTS_SCHEDULES)) {
      await this.scheduler.upsertJobScheduler(
        name,
        { pattern },
        { name, opts: { attempts: 1, removeOnComplete: 100, removeOnFail: 100 } },
      );
    }
    this.worker = new Worker<Partial<CapturePaymentJob>>(PAYMENTS_QUEUE, (job) => this.run(job), {
      connection,
      concurrency: 5,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "job"} ${job?.data.orderId ?? ""} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(
      `Processing ${PAYMENTS_QUEUE}; scheduled: ${Object.keys(PAYMENTS_SCHEDULES).join(", ")}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.scheduler?.close();
  }
}
