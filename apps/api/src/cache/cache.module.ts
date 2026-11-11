import { Global, Module } from "@nestjs/common";

import { CacheInvalidationService } from "./cache-invalidation.service.js";

/** Global: any write path can inject CacheInvalidationService. */
@Global()
@Module({
  providers: [CacheInvalidationService],
  exports: [CacheInvalidationService],
})
export class CacheModule {}
