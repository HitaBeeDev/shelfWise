import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { AccessTokens } from "./access-tokens.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { AuthEmails } from "./auth-emails.js";
import { ContractAuthGuard } from "./contract-auth.guard.js";
import { GoogleOAuth } from "./google-oauth.js";
import { SessionStore } from "./session-store.js";

@Module({
  controllers: [AuthController],
  providers: [
    AccessTokens,
    AuthEmails,
    AuthService,
    GoogleOAuth,
    SessionStore,
    { provide: APP_GUARD, useClass: ContractAuthGuard },
  ],
  exports: [AccessTokens, SessionStore, AuthService],
})
export class AuthModule {}
