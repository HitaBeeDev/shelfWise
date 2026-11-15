import { Module } from "@nestjs/common";

import { AccessTokens } from "./access-tokens.js";
import { AuthEmails } from "./auth-emails.js";
import { SessionStore } from "./session-store.js";

/**
 * Sign-up, sign-in, tokens and Google: email + password (argon2), JWT access tokens with rotating refresh tokens, Google OAuth2 linking, email verification and password reset.
 *
 * Built so far: the verification and password-reset emails (AuthEmails, CHECKLIST 15)
 * the refresh sessions in Redis (SessionStore, CHECKLIST 16) and access tokens
 * (AccessTokens, used by the live feed's handshake, CHECKLIST 17); the endpoints that
 * issue them are Phase 10.
 *
 * Contract routes: auth.*.
 */
@Module({
  providers: [AccessTokens, AuthEmails, SessionStore],
  exports: [AccessTokens, SessionStore],
})
export class AuthModule {}
