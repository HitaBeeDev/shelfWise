import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import type Stripe from "stripe";

import { inBackground } from "../../../common/background.js";
import { PaymentEventsService } from "../payment-events.service.js";

/** Stripe's retries, compressed for a demo. */
export const DEMO_RETRY_DELAYS_MS = [500, 2_000, 8_000] as const;

/**
 * Delivers events after the call that caused them, like Stripe. `deliverLater()` uses a
 * timer because the admin's refund calls the gateway while holding the order's row lock;
 * handling the event inline would wait on that lock forever. PaymentEventsService is
 * looked up lazily to break a dependency cycle through DemoGateway.
 */
@Injectable()
export class DemoWebhook implements OnModuleDestroy {
  private readonly log = new Logger("DemoWebhook");
  private readonly timers = new Set<NodeJS.Timeout>();

  constructor(private readonly moduleRef: ModuleRef) {}

  async deliverNow(event: Stripe.Event): Promise<void> {
    try {
      await this.events().handle(event);
    } catch (error) {
      this.log.warn(`${event.type} ${event.id} failed (${String(error)}), retrying`);
      this.deliverLater(event, 1);
    }
  }

  deliverLater(event: Stripe.Event, attempt = 0): void {
    const delay = attempt === 0 ? 50 : DEMO_RETRY_DELAYS_MS[attempt - 1];
    if (delay === undefined) {
      this.log.error(`${event.type} ${event.id}: gave up after ${attempt} attempts`);
      return;
    }
    // Tracked, so a serverless function stays up until the event is handled.
    let fired: () => void = () => undefined;
    inBackground(new Promise<void>((resolve) => (fired = resolve)));
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.events()
        .handle(event)
        .catch((error: unknown) => {
          this.log.warn(`${event.type} ${event.id} failed (${String(error)}), retrying`);
          this.deliverLater(event, attempt + 1);
        })
        .finally(fired);
    }, delay);
    this.timers.add(timer);
  }

  private events(): PaymentEventsService {
    return this.moduleRef.get(PaymentEventsService, { strict: false });
  }

  onModuleDestroy(): void {
    // A cleared timer never fires; its tracked promise stays pending, which only matters
    // to a function that is shutting down anyway.
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }
}
