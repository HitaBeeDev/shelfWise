import { Module } from "@nestjs/common";

import { BackInStockController } from "./back-in-stock.controller.js";
import { BackInStockService } from "./back-in-stock.service.js";
import { InventoryJobs } from "./inventory.jobs.js";
import { LowStockService } from "./low-stock.service.js";
import { NewBookNoticesService } from "./new-book-notices.service.js";
import { WishlistAlertsService } from "./wishlist-alerts.service.js";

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
