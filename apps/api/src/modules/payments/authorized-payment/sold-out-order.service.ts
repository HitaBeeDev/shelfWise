import { Injectable, Logger } from "@nestjs/common";

import type { Prisma } from "../../../generated/prisma/client.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../../queues/email-job.js";
import { transitionOrder } from "../../orders/transition-order.js";
import type { AfterCommit } from "../payment-event-work.js";
import { PaymentGateway } from "../payment-gateway.js";
import type { OrderToAuthorize } from "./authorized-order.js";

/** An authorized order with a book short: cancelled, never charged. */
@Injectable()
export class SoldOutOrders {
  private readonly log = new Logger("PaymentAuthorized");

  constructor(
    private readonly gateway: PaymentGateway,
    private readonly emails: EmailQueue,
  ) {}

  /**
   * The cart is left as it is so it shows the books as sold out. The after-commit steps
   * are independent so one failing doesn't stop the others. If Stripe can't be reached to
   * release the authorisation, the bank drops it after ~7 days; nothing is ever charged.
   */
  async cancel(
    tx: Prisma.TransactionClient,
    eventId: string,
    { orderId, isDemo, intent }: OrderToAuthorize,
    short: string[],
  ): Promise<AfterCommit> {
    await transitionOrder(tx, orderId, "PENDING", "CANCELLED", { cancelReason: "OUT_OF_STOCK" });
    this.log.warn(
      `${eventId}: order ${orderId} CANCELLED, sold out: ${short.join(", ") || "a deleted book"}`,
    );
    return async () => {
      const results = await Promise.allSettled([
        this.gateway.cancelAuthorization(intent.id, orderId),
        this.emails.enqueue(EMAIL_JOBS.orderSoldOut, orderId),
        isDemo ? undefined : this.emails.enqueue(EMAIL_JOBS.adminOrderSoldOut, orderId),
      ]);
      const failed = results.flatMap((r) =>
        r.status === "rejected"
          ? [r.reason instanceof Error ? r.reason.message : String(r.reason)]
          : [],
      );
      if (failed.length > 0) throw new Error(`sold-out follow-up: ${failed.join("; ")}`);
    };
  }
}
