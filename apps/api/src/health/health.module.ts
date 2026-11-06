import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";

import { HealthController } from "./health.controller.js";

/**
 * Liveness and readiness (contract routes: health.*). Infrastructure, not a domain: the
 * database and Redis clients come from the global PrismaModule and RedisModule.
 */
@Module({
  // Terminus logs a failed check with the driver's error, through pino.
  imports: [TerminusModule.forRoot({ errorLogStyle: "json" })],
  controllers: [HealthController],
})
export class HealthModule {}
