import type { AuthUser } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

export const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  emailVerifiedAt: true,
} as const;
export type UserRow = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;

export const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  emailVerified: u.emailVerifiedAt !== null,
});
