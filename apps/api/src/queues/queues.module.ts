import { Global, Module } from "@nestjs/common";

import { GuestCartRetentionService } from "../modules/cart/guest-cart-retention.service.js";
import { DemoModule } from "../modules/demo/demo.module.js";
import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import { EmailQueue } from "./email.queue.js";
import { EmbeddingsQueue } from "./embeddings.queue.js";
import { InventoryQueue } from "./inventory.queue.js";
import { MaintenanceJobs } from "./maintenance.jobs.js";
import { PaymentsQueue } from "./payments.queue.js";
import { SweepScheduler } from "./sweeps.js";

@Global()
@Module({
  imports: [DemoModule],
  providers: [
    EmbeddingsQueue,
    EmailQueue,
    PaymentsQueue,
    InventoryQueue,
    MaintenanceJobs,
    SweepScheduler,
    SearchLogRetentionService,
    GuestCartRetentionService,
  ],
  exports: [
    EmbeddingsQueue,
    EmailQueue,
    PaymentsQueue,
    InventoryQueue,
    MaintenanceJobs,
    SweepScheduler,
  ],
})
export class QueuesModule {}
