import { Injectable, Logger } from "@nestjs/common";
import { cacheTags } from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../../cache/cache-invalidation.service.js";
import { PaymentGateway } from "../../../payments/payment-gateway.js";
import type { NewAmount } from "./locked-order.js";

/**
 * What a customer change needs after commit: payment provider calls never run inside a
 * transaction. Each step is tried; a failure is logged, never undoes the change.
 */
@Injectable()
export class ChangeFollowUp {
  private readonly log = new Logger("OrderChanges");

  constructor(
    private readonly gateway: PaymentGateway,
    private readonly cache: CacheInvalidationService,
  ) {}

  async afterCommit(
    orderId: string,
    release: string | null,
    newAmount: NewAmount | null,
    restocked: { id: string; slug: string }[],
  ): Promise<void> {
    const steps: Promise<unknown>[] = [];
    if (release) steps.push(this.gateway.cancelAuthorization(release, orderId));
    if (newAmount) steps.push(this.gateway.updateAmount(newAmount.pi, orderId, newAmount.cents));
    if (restocked.length > 0) {
      steps.push(
        this.cache.invalidate([cacheTags.books, ...restocked.map((b) => cacheTags.book(b.slug))]),
      );
    }
    for (const result of await Promise.allSettled(steps)) {
      if (result.status === "rejected") {
        this.log.error(`Order ${orderId}: after a customer change: ${String(result.reason)}`);
      }
    }
  }
}
