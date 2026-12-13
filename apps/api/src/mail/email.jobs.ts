import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { isDemoAddress } from "../modules/demo/demo-address.js";
import type { EmailJobData, EmailJobName } from "../queues/email-job.js";
import { QUEUES, workerOptions } from "../queues/queues.js";
import { type MailMessage, MailTransport } from "./mail-transport.js";

/**
 * Null when there's nothing to send any more, e.g. the order was refunded before the
 * confirmation went out.
 */
export type EmailComposer = (data: EmailJobData) => Promise<MailMessage | null>;

/** For logs: never the token or a gift card code. */
const about = (data: EmailJobData) => {
  if ("notice" in data) return `${data.notice} ${data.refId}`;
  if ("giftCardId" in data) return `gift card ${data.giftCardId}`;
  if ("orderId" in data) return data.orderId;
  if ("wishlistAlert" in data) return `wishlist ${data.wishlistId}, book ${data.productId}`;
  if ("userId" in data && "productId" in data) return `user ${data.userId}, book ${data.productId}`;
  if ("productId" in data) return data.productId;
  return `user ${data.userId}`;
};

export type EmailOutcome = "sent" | `skipped: ${string}`;

/**
 * Domain modules register a composer per template, so mail never reads orders itself.
 * Composers read data when the job runs, never from the payload, so an email is never
 * older than the database. A job without a composer fails unrecoverably and waits in the
 * failed set; send failures are retried with backoff.
 */
@Injectable()
export class EmailJobs implements OnModuleDestroy {
  private readonly log = new Logger("EmailJobs");
  private readonly composers = new Map<string, EmailComposer>();
  private worker: Worker<EmailJobData> | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly transport: MailTransport,
  ) {}

  register(name: EmailJobName, composer: EmailComposer): void {
    if (this.composers.has(name)) throw new Error(`Email ${name} registered twice`);
    this.composers.set(name, composer);
  }

  async run(job: Pick<Job<EmailJobData>, "name" | "data">): Promise<EmailOutcome> {
    const compose = this.composers.get(job.name);
    if (!compose) {
      throw new UnrecoverableError(`No template for email ${job.name} yet: kept as failed`);
    }
    const message = await compose(job.data);
    if (!message) {
      this.log.log(`${job.name} for ${about(job.data)}: nothing to send`);
      return "skipped: nothing to send";
    }
    if (isDemoAddress(message.to)) {
      this.log.log(`${job.name} for ${about(job.data)}: not sent, demo account`);
      return "skipped: demo account";
    }
    await this.transport.send(message);
    this.log.log(`${job.name} for ${about(job.data)} sent through ${this.transport.name}`);
    return "sent";
  }

  /** Worker process only. */
  start(): void {
    this.worker = new Worker<EmailJobData>(QUEUES.email, (job) => this.run(job), {
      ...workerOptions(this.config.env.REDIS_URL),
      concurrency: 5,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "email"} ${job ? about(job.data) : ""} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${QUEUES.email}: ${[...this.composers.keys()].join(", ") || "none"}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
