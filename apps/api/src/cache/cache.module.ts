import { Global, Module } from "@nestjs/common";

import { CacheInvalidationService } from "./cache-invalidation.service.js";
import { ResponseCache } from "./response-cache.js";

/**
 * Global: any write path can inject CacheInvalidationService, any read path ResponseCache
 * (cache-aside, CHECKLIST 16).
 */
@Global()
@Module({
  providers: [CacheInvalidationService, ResponseCache],
  exports: [CacheInvalidationService, ResponseCache],
})
export class CacheModule {}
