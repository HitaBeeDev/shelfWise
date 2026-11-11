import { Global, Module } from "@nestjs/common";

import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import { EmbeddingsQueue } from "./embeddings.queue.js";
import { MaintenanceJobs } from "./maintenance.jobs.js";

/** Global: write paths inject the queue producers. Processors live in the worker (Phase 15). */
@Global()
@Module({
  providers: [EmbeddingsQueue, MaintenanceJobs, SearchLogRetentionService],
  exports: [EmbeddingsQueue, MaintenanceJobs],
})
export class QueuesModule {}
