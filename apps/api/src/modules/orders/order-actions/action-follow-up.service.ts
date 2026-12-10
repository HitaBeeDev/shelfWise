import { Injectable, Logger } from "@nestjs/common";
import { cacheTags, type OrderStatus, type UpdateOrderStatusInput } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../../queues/email-job.js";
import { InventoryQueue } from "../../../queues/inventory.queue.js";

export interface ActionOutcome {
  number: string;
  from: OrderStatus;
  to: OrderStatus;
  restocked: { id: string; slug: string }[];
}

/** What an admin action needs after commit: fresh caches, stock checks, the shipping email. */
@Injectable()
export class ActionFollowUp {
  private readonly log = new Logger("OrderActions");

  constructor(
    private readonly cache: CacheInvalidationService,
    private readonly emails: EmailQueue,
    private readonly inventory: InventoryQueue,
  ) {}

  /** Independent steps, so one failing doesn't stop the others. */
  async afterCommit(
    orderId: string,
    input: UpdateOrderStatusInput,
    { number, restocked, to }: ActionOutcome,
  ): Promise<void> {
    const steps: Promise<unknown>[] = [];
    if (restocked.length > 0) {
      steps.push(
        this.cache.invalidate([cacheTags.books, ...restocked.map((b) => cacheTags.book(b.slug))]),
        this.inventory.enqueueStockCheck(restocked.map((b) => b.id)),
      );
    }
    // Sent with the last parcel; it lists every parcel's tracking.
    if (input.action === "SHIP" && to === "SHIPPED") {
      steps.push(this.emails.enqueue(EMAIL_JOBS.orderShipped, orderId));
    }
    for (const result of await Promise.allSettled(steps)) {
      if (result.status === "rejected") {
        this.log.error(`Order ${number}: after ${input.action}: ${String(result.reason)}`);
      }
    }
  }
}
