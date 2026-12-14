import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { DemoModule } from "../demo/demo.module.js";
import { AccessTokens } from "./access-tokens.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { AuthProfileService } from "./auth-profile.service.js";
import { AuthSessions } from "./auth-sessions.js";
import { ContractAuthGuard } from "./contract-auth.guard.js";
import { DemoController } from "./demo.controller.js";
import { SessionStore } from "./session-store.js";

@Module({
  imports: [DemoModule],
  controllers: [AuthController, DemoController],
  providers: [
    AccessTokens,
    AuthService,
    AuthProfileService,
    AuthSessions,
    SessionStore,
    { provide: APP_GUARD, useClass: ContractAuthGuard },
  ],
  exports: [AccessTokens, SessionStore, AuthProfileService],
})
export class AuthModule {}
