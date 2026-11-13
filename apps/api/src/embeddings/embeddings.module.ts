import { Global, Module } from "@nestjs/common";

import { EmbeddingJobs } from "./embedding.jobs.js";
import { EmbeddingService, TransformersEmbeddingService } from "./embedding.service.js";

/**
 * Global: inject `EmbeddingService`. Swap the provider here. EmbeddingJobs is the
 * `embeddings` queue's processor, started by the worker only.
 */
@Global()
@Module({
  providers: [{ provide: EmbeddingService, useClass: TransformersEmbeddingService }, EmbeddingJobs],
  exports: [EmbeddingService, EmbeddingJobs],
})
export class EmbeddingsModule {}
