import type { Role } from "@shelfwise/shared";
import type { Request } from "express";

/** The signed-in user on a request, as Phase 10's JWT guards will set it (`req.user`). */
export interface RequestUser {
  id: string;
  role: Role;
}

/**
 * The signed-in user, or null for a guest. Until Phase 10 (JwtAuthGuard and its optional
 * variant for `auth: "optional"` routes) nothing sets `req.user`, so every request is a
 * guest; routes that read it already behave correctly once it is set.
 */
export function requestUser(req: Request): RequestUser | null {
  const user = (req as Request & { user?: RequestUser }).user;
  return user?.id ? user : null;
}
