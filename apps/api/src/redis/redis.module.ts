import { Global, Module } from "@nestjs/common";

import { EvictionPolicyCheck } from "./eviction-policy.js";
import { RedisService } from "./redis.service.js";

/**
 * Global: any module can inject RedisService without importing this module. Checks the
 * eviction policy on boot (API and worker), see eviction-policy.ts.
 */
@Global()
@Module({
  providers: [RedisService, EvictionPolicyCheck],
  exports: [RedisService],
})
export class RedisModule {}
