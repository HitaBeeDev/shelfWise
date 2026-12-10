import { Global, Module } from "@nestjs/common";

import { EmbeddingJobs } from "./embedding.jobs.js";
import { EmbeddingService } from "./embedding.service.js";
import { TransformersEmbeddingService } from "./transformers-embedding.service.js";

@Global()
@Module({
  providers: [{ provide: EmbeddingService, useClass: TransformersEmbeddingService }, EmbeddingJobs],
  exports: [EmbeddingService, EmbeddingJobs],
})
export class EmbeddingsModule {}
