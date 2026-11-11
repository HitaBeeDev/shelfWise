import { Global, Module } from "@nestjs/common";

import { EmbeddingService, TransformersEmbeddingService } from "./embedding.service.js";

/** Global: inject `EmbeddingService`. Swap the provider here. */
@Global()
@Module({
  providers: [{ provide: EmbeddingService, useClass: TransformersEmbeddingService }],
  exports: [EmbeddingService],
})
export class EmbeddingsModule {}
