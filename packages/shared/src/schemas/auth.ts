import { z } from "zod";

import { emailSchema, idSchema } from "./common";

/**
 * The privacy policy lists these. All are httpOnly and strictly necessary, so they need
 * no consent.
 */
export const COOKIES = {
  /** Rotating; path /api/v1/auth. */
  refresh: "sw_refresh",
  guestCart: "sw_cart",
  /** State and PKCE verifier for one Google sign-in, 10 minutes. */
  google: "sw_google",
} as const;

/** The emails quote these, so keep them in sync with the token TTLs. */
export const EMAIL_VERIFICATION_TTL_HOURS = 24;
export const PASSWORD_RESET_TTL_MINUTES = 30;

export const ACCESS_TOKEN_TTL_MINUTES = 15;
/**
 * Sliding: each refresh restarts the 7 days. The replaced token stays valid for
 * REFRESH_GRACE_SECONDS so two tabs refreshing at once don't look like token theft.
 */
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
  /** A temporary account from the public demo. Defaulted for older APIs. */
  demo: z.boolean().default(false),
});
export type AuthUser = z.infer<typeof authUserSchema>;

/** The refresh token travels only in the httpOnly cookie. */
export const authResponseSchema = z.object({
  accessToken: z.string().min(1),
  user: authUserSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const meSchema = authUserSchema.extend({
  /** Linked only when both emails are verified. */
  googleLinked: z.boolean(),
  hasPassword: z.boolean(),
});
export type Me = z.infer<typeof meSchema>;

const emailTokenSchema = z.string().min(16).max(512);

export const verifyEmailInputSchema = z.object({ token: emailTokenSchema });

/** Always answers 204, whether or not the email exists (no account enumeration). */
export const emailOnlyInputSchema = z.object({ email: emailSchema });

export const resetPasswordInputSchema = z.object({
  token: emailTokenSchema,
  password: passwordSchema,
});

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

export const deleteAccountInputSchema = z.object({
  confirm: z.literal("DELETE", { error: 'Type "DELETE" to confirm.' }),
});

/**
 * Public demo accounts (docs/DATABASE.md "Demo accounts"); the passwords are public on
 * purpose. The seed only sets them locally or with SEED_DEMO_ACCOUNTS=true, so elsewhere
 * these accounts can't sign in. `.test` is reserved, so no real inbox receives their mail.
 */
export const DEMO_ACCOUNTS = {
  customer: { email: "reader@shelfwise.test", password: "shelfwise-reader", name: "Rosa Reader" },
  admin: { email: "admin@shelfwise.test", password: "shelfwise-admin", name: "Ada Admin" },
  /** Shown on the sign-in page. Nobody is signed in to it: each sign-in gets its own copy. */
  guest: {
    email: "demo@shelfwise.example",
    password: "ShelfwiseDemo!2027",
    name: "Demo Reader",
  },
} as const;

/** Hours without activity after which a demo visitor's account and data are deleted. */
export const DEMO_SESSION_TTL_HOURS = 24;
export const DEMO_RESTRICTED = "Unavailable in demo mode.";
