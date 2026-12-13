import { Injectable, Logger } from "@nestjs/common";
import { DEMO_ACCOUNTS, simulateDemoPayment } from "@shelfwise/shared";

import { AppConfig } from "../../../config/config.module.js";
import { SavedMethodsService } from "../../payments/saved-methods.service.js";

const TEST_CARD = "4242424242424242";

/**
 * Saved the way checkout saves a card, so only brand, last 4 and expiry are kept. With
 * Stripe, saved cards live at Stripe, so the demo starts without one.
 */
@Injectable()
export class DemoCard {
  private readonly log = new Logger("Demo");

  constructor(
    private readonly savedMethods: SavedMethodsService,
    private readonly config: AppConfig,
  ) {}

  async save(userId: string, now: Date): Promise<void> {
    if (this.config.env.PAYMENT_PROVIDER !== "demo") return;
    const card = {
      number: TEST_CARD,
      expMonth: 12,
      expYear: now.getUTCFullYear() + 3,
      cvc: "123",
      holder: DEMO_ACCOUNTS.guest.name,
    };
    const outcome = simulateDemoPayment({ method: "card", card, save: true }, 1);
    if (outcome.status !== "succeeded" || !outcome.savable) return;
    await this.savedMethods.save(userId, outcome.savable).catch((error: unknown) => {
      this.log.warn(`Demo card for ${userId} not saved: ${String(error)}`);
    });
  }
}
