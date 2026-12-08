import type { Role } from "@shelfwise/shared";
import type { Request } from "express";

/** Set on `req.user` by ContractAuthGuard. */
export interface RequestUser {
  id: string;
  role: Role;
}

/**
 * Null for a guest.
 */
export function requestUser(req: Request): RequestUser | null {
  const user = (req as Request & { user?: RequestUser }).user;
  return user?.id ? user : null;
}
