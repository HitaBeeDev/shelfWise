import { z } from "zod";

import { emailSchema, idSchema } from "./common";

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
