import { Module } from "@nestjs/common";

import { AuthEmails } from "./auth-emails.js";

/**
 * Sign-up, sign-in, tokens and Google: email + password (argon2), JWT access tokens with rotating refresh tokens, Google OAuth2 linking, email verification and password reset.
 *
 * Built so far: the verification and password-reset emails (AuthEmails, CHECKLIST 15);
 * the flows that issue their tokens are Phase 10.
 *
 * Contract routes: auth.*.
 */
@Module({ providers: [AuthEmails] })
export class AuthModule {}
