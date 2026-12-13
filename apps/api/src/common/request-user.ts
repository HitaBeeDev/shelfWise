import { UnauthorizedException } from "@nestjs/common";
import type { Role } from "@shelfwise/shared";
import type { Request } from "express";

export const SIGN_IN = "Sign in to continue.";

/** Set on `req.user` by ContractAuthGuard. */
export interface RequestUser {
  id: string;
  role: Role;
  demo?: boolean;
}

/**
 * Null for a guest.
 */
export function requestUser(req: Request): RequestUser | null {
  const user = (req as Request & { user?: RequestUser }).user;
  return user?.id ? user : null;
}

/**
 * For routes whose contract requires a user. The guard has already answered 401 for guests;
 * this fails closed the same way if a route is ever misconfigured.
 */
export function signedInUser(req: Request): RequestUser {
  const user = requestUser(req);
  if (!user) throw new UnauthorizedException(SIGN_IN);
  return user;
}
