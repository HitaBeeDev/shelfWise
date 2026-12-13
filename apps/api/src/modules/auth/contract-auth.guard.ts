import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { DEMO_RESTRICTED } from "@shelfwise/shared";
import type { Request } from "express";

import { contractRouteOf } from "../../common/contract-route.js";
import { type RequestUser, SIGN_IN } from "../../common/request-user.js";
import { AccessTokens } from "./access-tokens.js";

export const SESSION_EXPIRED = "Your session expired. Sign in again.";
export const ADMINS_ONLY = "Only admins can do this.";

function bearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

/**
 * One global guard driven by the contract, so a route can't be left unprotected by
 * forgetting a decorator. An invalid token is a 401 even on `optional` routes, never a
 * silent guest, so the web client refreshes and retries. A demotion takes effect within
 * the token's 15 minutes.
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
      const user: RequestUser = { id: claims.userId, role: claims.role, demo: claims.demo };
      Object.assign(req, { user });
      if (level === "admin" && user.role !== "ADMIN") throw new ForbiddenException(ADMINS_ONLY);
      if (user.demo && route.def.demo === "blocked") throw new ForbiddenException(DEMO_RESTRICTED);
      return true;
    }
    if (level === "optional") return true;
    throw new UnauthorizedException(SIGN_IN);
  }
}
