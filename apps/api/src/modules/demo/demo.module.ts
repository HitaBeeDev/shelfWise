import { Module } from "@nestjs/common";

import { RateLimitStorageModule } from "../../rate-limit/rate-limit.module.js";
import { SavedMethodsService } from "../payments/saved-methods.service.js";
import { DemoCard } from "./data/demo-card.js";
import { DemoStartLimit } from "./demo-start-limit.js";
import { DemoVisitors } from "./demo-visitors.service.js";

@Module({
  imports: [RateLimitStorageModule],
  // SavedMethodsService is stateless; importing PaymentsModule would close a cycle.
  providers: [DemoVisitors, DemoStartLimit, DemoCard, SavedMethodsService],
  exports: [DemoVisitors, DemoStartLimit],
})
export class DemoModule {}
