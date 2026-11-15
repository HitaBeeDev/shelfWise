import { Module } from "@nestjs/common";

import { AuthEmails } from "./auth-emails.js";
import { SessionStore } from "./session-store.js";

/**
 * Sign-up, sign-in, tokens and Google: email + password (argon2), JWT access tokens with rotating refresh tokens, Google OAuth2 linking, email verification and password reset.
 *
 * Built so far: the verification and password-reset emails (AuthEmails, CHECKLIST 15)
 * and the refresh sessions in Redis (SessionStore, CHECKLIST 16); the endpoints that use
 * them are Phase 10.
 *
 * Contract routes: auth.*.
 */
@Module({ providers: [AuthEmails, SessionStore], exports: [SessionStore] })
export class AuthModule {}
