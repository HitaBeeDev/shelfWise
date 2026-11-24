import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import type Stripe from "stripe";

import { PaymentEventsService } from "../payment-events.service.js";

/** Like Stripe's retries, compressed for a demo: 0.5 s, 2 s, 8 s, then give up (logged). */
export const DEMO_RETRY_DELAYS_MS = [500, 2_000, 8_000] as const;

/**
 * ★ The demo provider's webhook sender. Stripe delivers events **after** the API call
 * that caused them, from outside, and retries a delivery that failed. This does the same
 * inside the process:
 *
 * - `deliverLater()`: on a timer, never inside the caller's call. The admin's refund calls
 *   the gateway while it holds the order's row lock; an event handled right there would
 *   wait for that same lock forever. Delivered a moment later, it waits for the commit and
 *   then finds the order REFUNDED, exactly like Stripe's `charge.refunded` does.
 * - `deliverNow()`: the confirm request (no lock held), so the browser hears the outcome
 *   at once; a failed delivery falls back to the retries.
 *
 * PaymentEventsService is looked up lazily: it depends (through the handlers) on the
 * PaymentGateway, which is the DemoGateway that depends on this.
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
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.events()
        .handle(event)
        .catch((error: unknown) => {
          this.log.warn(`${event.type} ${event.id} failed (${String(error)}), retrying`);
          this.deliverLater(event, attempt + 1);
        });
    }, delay);
    this.timers.add(timer);
  }

  private events(): PaymentEventsService {
    return this.moduleRef.get(PaymentEventsService, { strict: false });
  }

  onModuleDestroy(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }
}
