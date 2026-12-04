import { z } from "zod";

import { emailSchema, idSchema } from "./common";

/**
 * Cookie names, part of the contract: the API sets them, the mock copies them, and the
 * privacy policy lists them. Both are httpOnly and strictly necessary (no consent needed).
 */
export const COOKIES = {
  /** Refresh token (rotating), 7 days, path /api/v1/auth. */
  refresh: "sw_refresh",
  /** Guest cart id, path /api/v1. */
  guestCart: "sw_cart",
  /** One "Continue with Google" round trip (state + PKCE verifier), 10 min, path /api/v1/auth/google. */
  google: "sw_google",
} as const;

/**
 * How long the emailed one-time links work (CHECKLIST 10.1): the verification link 24 h,
 * the password-reset link 30 min. The API issues tokens with these, and the emails say so.
 */
export const EMAIL_VERIFICATION_TTL_HOURS = 24;
export const PASSWORD_RESET_TTL_MINUTES = 30;

/**
 * Refresh sessions (CHECKLIST 10.1 / 16): a refresh token works for 7 days after its last
 * use (each refresh starts the 7 days again), and the token it replaced is still accepted
 * for 30 s, so two tabs refreshing at once don't look like a stolen token.
 */
/** Access tokens (JWT) live 15 minutes; the client refreshes them with the cookie. */
export const ACCESS_TOKEN_TTL_MINUTES = 15;
export const REFRESH_TOKEN_TTL_DAYS = 7;
export const REFRESH_GRACE_SECONDS = 30;

export const PASSWORD_MIN_LENGTH = 8;
/** argon2 hashes any length, but unbounded input is a DoS vector. */
export const PASSWORD_MAX_LENGTH = 128;

export const roleSchema = z.enum(["CUSTOMER", "ADMIN"]);
export type Role = z.infer<typeof roleSchema>;

const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

export const registerInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1).max(100),
});
export type RegisterInput = z.infer<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email: emailSchema,
  // No length rules on login: they would leak the password policy to old accounts.
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginInputSchema>;

export const authUserSchema = z.object({
  id: idSchema,
  email: z.email(),
  name: z.string(),
  role: roleSchema,
  emailVerified: z.boolean(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

/** The refresh token travels in an httpOnly cookie, never in this body. */
export const authResponseSchema = z.object({
  accessToken: z.string().min(1),
  user: authUserSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

/** Signed-in user's own profile (`GET /auth/me`). */
export const meSchema = authUserSchema.extend({
  /** Signed in with Google at least once (DECISIONS: linked only when both emails are verified). */
  googleLinked: z.boolean(),
  hasPassword: z.boolean(),
});
export type Me = z.infer<typeof meSchema>;

/** One-time tokens from emailed links (verification, password reset). */
const emailTokenSchema = z.string().min(16).max(512);

export const verifyEmailInputSchema = z.object({ token: emailTokenSchema });
export type VerifyEmailInput = z.infer<typeof verifyEmailInputSchema>;

/** Always answers 204, whether or not the email exists (no account enumeration). */
export const emailOnlyInputSchema = z.object({ email: emailSchema });
export type EmailOnlyInput = z.infer<typeof emailOnlyInputSchema>;

export const resetPasswordInputSchema = z.object({
  token: emailTokenSchema,
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;

export const updateProfileInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
});
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;

export const changePasswordInputSchema = z
  .object({
    /** Absent for Google-only accounts setting their first password. */
    currentPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH).optional(),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one.",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

/** Deleting an account anonymizes its orders (GDPR) and can't be undone. */
export const deleteAccountInputSchema = z.object({
  confirm: z.literal("DELETE", { error: 'Type "DELETE" to confirm.' }),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountInputSchema>;

/**
 * The public demo accounts (docs/DATABASE.md "Demo accounts"): the same in the real seed
 * and in the website's test mocks. The passwords are
 * public on purpose. The real seed only gives these accounts a password in the local
 * database or when SEED_DEMO_ACCOUNTS=true (the public demo deployment); anywhere else
 * they can't sign in. `.test` is a reserved domain: no real inbox can receive mail there.
 */
export const DEMO_ACCOUNTS = {
  customer: { email: "reader@shelfwise.test", password: "shelfwise-reader", name: "Rosa Reader" },
  admin: { email: "admin@shelfwise.test", password: "shelfwise-admin", name: "Ada Admin" },
} as const;
