import { Module } from "@nestjs/common";

import { InventoryJobs } from "./inventory.jobs.js";
import { LowStockService } from "./low-stock.service.js";

/**
 * Stock: reservation on authorisation with conditional updates (no overselling), release on cancel/expiry, low-stock alerts. Its admin screens are routed through admin.
 *
 * Low-stock alerts (CHECKLIST 15): LowStockService + the `inventory` queue's processor
 * (InventoryJobs, worker only). Producers queue checks through InventoryQueue.
 *
 * Contract routes: admin inventory routes, via AdminModule.
 */
@Module({ providers: [LowStockService, InventoryJobs], exports: [InventoryJobs] })
export class InventoryModule {}
