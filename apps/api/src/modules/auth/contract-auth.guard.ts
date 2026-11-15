import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

import { contractRouteOf } from "../../common/contract-route.js";
import type { RequestUser } from "../../common/request-user.js";
import { AccessTokens } from "./access-tokens.js";

export const SIGN_IN = "Sign in to continue.";
export const SESSION_EXPIRED = "Your session expired. Sign in again.";
export const ADMINS_ONLY = "Only admins can do this.";

/** `Authorization: Bearer <token>` → the token, or null (absent or another scheme). */
function bearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

/**
 * ★ Who may call a route comes from the contract (CHECKLIST 10.3), one global guard for
 * all of them, so a route can't be left unprotected by forgetting a decorator:
 *
 * - `public`, `stripe-signature`, `refresh-cookie`: no access token needed (the last two
 *   prove themselves: Stripe's signature, the refresh cookie).
 * - `optional`: a valid access token signs the request in (`req.user`), none is a guest.
 * - `user`: a valid access token, else 401.
 * - `admin`: a valid access token with role ADMIN, else 401 (none) or 403 (not an admin).
 *
 * A token that is present but invalid or expired is a 401 on `optional`, `user` and
 * `admin` routes, never a silent guest: the web client then refreshes once and retries
 * (`apps/web/src/lib/api.ts`). On public routes it is ignored.
 *
 * The role comes from the 15-minute token (a demotion takes effect within 15 minutes;
 * the live feed's handshake checks the database instead, as its sockets stay open).
 */
@Injectable()
export class ContractAuthGuard implements CanActivate {
  constructor(private readonly tokens: AccessTokens) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== "http") return true;
    const req = context.switchToHttp().getRequest<Request>();
    const route = contractRouteOf(req);
    if (!route) return true;
    const level = route.def.auth;
    if (level === "public" || level === "stripe-signature" || level === "refresh-cookie") {
      return true;
    }

    const token = bearer(req);
    if (token) {
      const claims = await this.tokens.verify(token);
      if (!claims) throw new UnauthorizedException(SESSION_EXPIRED);
      const user: RequestUser = { id: claims.userId, role: claims.role };
      Object.assign(req, { user });
      if (level === "admin" && user.role !== "ADMIN") throw new ForbiddenException(ADMINS_ONLY);
      return true;
    }
    if (level === "optional") return true;
    throw new UnauthorizedException(SIGN_IN);
  }
}
