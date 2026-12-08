import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";

import { HealthController } from "./health.controller.js";

@Module({
  // Terminus logs a failed check with the driver's error, through pino.
  imports: [TerminusModule.forRoot({ errorLogStyle: "json" })],
  controllers: [HealthController],
})
export class HealthModule {}
