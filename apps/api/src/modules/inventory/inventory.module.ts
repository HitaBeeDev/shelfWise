import { Module } from "@nestjs/common";

import { BackInStockController } from "./back-in-stock.controller.js";
import { BackInStockService } from "./back-in-stock.service.js";
import { InventoryJobs } from "./inventory.jobs.js";
import { LowStockService } from "./low-stock.service.js";
import { NewBookNoticesService } from "./new-book-notices.service.js";
import { WishlistAlertsService } from "./wishlist-alerts.service.js";

/**
 * Stock: reservation on authorisation with conditional updates (no overselling), release on cancel/expiry, low-stock alerts. Its admin screens are routed through admin.
 *
 * Low-stock alerts (CHECKLIST 15): LowStockService + the `inventory` queue's processor
 * (InventoryJobs, worker only). Producers queue checks through InventoryQueue.
 *
 * Back-in-stock notices (CHECKLIST 15): BackInStockService, sent by the same jobs.
 *
 * New-book notices to followers (CHECKLIST 25.5): NewBookNoticesService, same jobs too.
 *
 * Restock / list-price emails for wishlists (CHECKLIST 25.6): WishlistAlertsService, same jobs.
 *
 * Contract routes: books.notifyMe, books.cancelNotifyMe; admin inventory routes, via AdminModule.
 */
@Module({
  controllers: [BackInStockController],
  providers: [
    LowStockService,
    BackInStockService,
    NewBookNoticesService,
    WishlistAlertsService,
    InventoryJobs,
  ],
  exports: [InventoryJobs],
})
export class InventoryModule {}
