import { Global, Module } from "@nestjs/common";

import { EmbeddingsQueue } from "./embeddings.queue.js";

/** Global: write paths inject the queue producers. Processors live in the worker (Phase 15). */
@Global()
@Module({
  providers: [EmbeddingsQueue],
  exports: [EmbeddingsQueue],
})
export class QueuesModule {}
