import { Module } from "@nestjs/common";

import { BackInStockController } from "./back-in-stock.controller.js";
import { BackInStockService } from "./back-in-stock.service.js";
import { BackInStockEmails } from "./back-in-stock/back-in-stock-emails.service.js";
import { BackInStockSubscriptions } from "./back-in-stock/back-in-stock-subscriptions.service.js";
import { InventoryJobs } from "./inventory.jobs.js";
import { LowStockService } from "./low-stock.service.js";
import { LowStockEmails } from "./low-stock/low-stock-emails.service.js";
import { NewBookNoticesService } from "./new-book-notices.service.js";
import { NewBookEmails } from "./new-books/new-book-emails.service.js";
import { WishlistAlertsService } from "./wishlist-alerts.service.js";
import { WishlistAlertEmails } from "./wishlist-alerts/wishlist-alert-emails.service.js";

@Module({
  controllers: [BackInStockController],
  providers: [
    LowStockService,
    LowStockEmails,
    BackInStockService,
    BackInStockSubscriptions,
    BackInStockEmails,
    NewBookNoticesService,
    NewBookEmails,
    WishlistAlertsService,
    WishlistAlertEmails,
    InventoryJobs,
  ],
  exports: [InventoryJobs],
})
export class InventoryModule {}
