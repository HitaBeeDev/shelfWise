import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { DemoModule } from "../demo/demo.module.js";
import { AccessTokens } from "./access-tokens.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { AuthEmails } from "./auth-emails.js";
import { AuthProfileService } from "./auth-profile.service.js";
import { AuthSessions } from "./auth-sessions.js";
import { ContractAuthGuard } from "./contract-auth.guard.js";
import { DemoController } from "./demo.controller.js";
import { EmailVerificationController } from "./email-verification.controller.js";
import { EmailVerificationService } from "./email-verification.service.js";
import { GoogleAccountsService } from "./google-accounts.service.js";
import { GoogleAuthController } from "./google-auth.controller.js";
import { GoogleOAuth } from "./google-oauth.js";
import { SessionStore } from "./session-store.js";

@Module({
  imports: [DemoModule],
  controllers: [AuthController, DemoController, GoogleAuthController, EmailVerificationController],
  providers: [
    AccessTokens,
    AuthEmails,
    AuthService,
    AuthProfileService,
    AuthSessions,
    EmailVerificationService,
    GoogleAccountsService,
    GoogleOAuth,
    SessionStore,
    { provide: APP_GUARD, useClass: ContractAuthGuard },
  ],
  exports: [AccessTokens, SessionStore, AuthProfileService],
})
export class AuthModule {}
