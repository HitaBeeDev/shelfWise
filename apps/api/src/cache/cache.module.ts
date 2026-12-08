import { Global, Module } from "@nestjs/common";

import { CacheInvalidationService } from "./cache-invalidation.service.js";
import { ResponseCache } from "./response-cache.js";

@Global()
@Module({
  providers: [CacheInvalidationService, ResponseCache],
  exports: [CacheInvalidationService, ResponseCache],
})
export class CacheModule {}
