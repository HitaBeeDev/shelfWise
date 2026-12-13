import { type AuthUser, DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

export const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  emailVerifiedAt: true,
  demoExpiresAt: true,
} as const;
export type UserRow = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;

/** A demo visitor sees the published address, not their row's internal one. */
export const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
  email: u.demoExpiresAt ? DEMO_ACCOUNTS.guest.email : u.email,
  name: u.name,
  role: u.role,
  emailVerified: u.emailVerifiedAt !== null,
  demo: u.demoExpiresAt !== null,
});
