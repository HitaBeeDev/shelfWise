import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { AccessTokens } from "./access-tokens.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { AuthEmails } from "./auth-emails.js";
import { ContractAuthGuard } from "./contract-auth.guard.js";
import { GoogleOAuth } from "./google-oauth.js";
import { SessionStore } from "./session-store.js";

/**
 * Sign-up, sign-in, tokens and Google: email + password (argon2), JWT access tokens with rotating refresh tokens, Google OAuth2 linking, email verification and password reset.
 *
 * Built: register, login, refresh, logout(-all), me, email verification (AuthController,
 * AuthService), sessions in Redis (SessionStore), access tokens (AccessTokens), the emails
 * (AuthEmails), Google sign-in (GoogleOAuth, 10.2) and ContractAuthGuard, which enforces
 * every route's contract `auth` level. Not yet: forgot / reset password.
 *
 * Contract routes: auth.*.
 */
@Module({
  controllers: [AuthController],
  providers: [
    AccessTokens,
    AuthEmails,
    AuthService,
    GoogleOAuth,
    SessionStore,
    // Every contract route's `auth` level, enforced in one place (contract-auth.guard.ts).
    { provide: APP_GUARD, useClass: ContractAuthGuard },
  ],
  exports: [AccessTokens, SessionStore, AuthService],
})
export class AuthModule {}
