import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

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
import { workerOptions } from "../../queues/queues.js";
import type { Sweep } from "../../queues/sweeps.js";
import { type CaptureWatchRun, CaptureWatchService } from "./capture-watch.service.js";
import { type ExpiryRun, OrderExpiryService } from "./order-expiry.service.js";
import { CaptureImpossibleError, PaymentGateway } from "./payment-gateway.js";

export type CaptureOutcome = "captured" | "already-captured" | `skipped: ${string}`;
type PaymentsJob = Pick<Job<Partial<CapturePaymentJob>>, "name" | "data">;

const ALREADY_PAID = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED", "REFUNDED"]);

/**
 * Captures only AUTHORIZED orders, idempotent per order. The order becomes PAID through
 * the `payment_intent.succeeded` webhook, not here, so the webhook stays the one source of
 * truth. Also owns the order-expiry and stuck-capture sweeps.
 */
@Injectable()
export class PaymentJobs implements OnModuleDestroy {
  private readonly log = new Logger("PaymentJobs");
  private worker: Worker<Partial<CapturePaymentJob>> | undefined;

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
      select: { status: true, stripePaymentIntentId: true, totalCents: true, giftCardCents: true },
    });
    if (!order) throw new UnrecoverableError(`No order ${orderId} to capture`);
    if (ALREADY_PAID.has(order.status)) return "already-captured";
    if (order.status !== "AUTHORIZED" || !order.stripePaymentIntentId) {
      // Never take money for an order whose stock isn't reserved.
      this.log.warn(`Order ${orderId} is ${order.status}: not captured`);
      return `skipped: ${order.status}`;
    }
    try {
      // Lines cancelled after authorisation aren't charged.
      const result = await this.gateway.capture(
        order.stripePaymentIntentId,
        orderId,
        order.totalCents - order.giftCardCents,
      );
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

  async run(job: PaymentsJob): Promise<CaptureOutcome | ExpiryRun | CaptureWatchRun> {
    if (job.name === EXPIRE_PENDING_ORDERS_JOB) return this.expiry.expireAbandoned();
    if (job.name === FLAG_STUCK_CAPTURES_JOB) return this.captureWatch.flagStuck();
    if (job.name !== CAPTURE_PAYMENT_JOB || !job.data.orderId) {
      throw new UnrecoverableError(`Unknown payments job: ${job.name}`);
    }
    return this.capture(job.data.orderId);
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
