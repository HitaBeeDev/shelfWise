import { Global, Module } from "@nestjs/common";

import { EvictionPolicyCheck } from "./eviction-policy.js";
import { RedisService } from "./redis.service.js";

@Global()
@Module({
  providers: [RedisService, EvictionPolicyCheck],
  exports: [RedisService],
})
export class RedisModule {}
