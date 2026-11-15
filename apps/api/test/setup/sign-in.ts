import type { INestApplication } from "@nestjs/common";
import type { Role } from "@shelfwise/shared";
import type { NextFunction, Request, Response } from "express";

import { AccessTokens } from "../../src/modules/auth/access-tokens.js";

/**
 * Signs requests in the way the website does (CHECKLIST 10.1): a real access token in
 * `Authorization: Bearer`, signed for whoever `current()` names (null: a guest). The
 * API's ContractAuthGuard verifies it and sets `req.user`, so tests go through the same
 * auth as production instead of faking `req.user`.
 *
 *   app.use(signedInAs(app, () => (signedIn ? { id: userId, role: "CUSTOMER" } : null)));
 */
export function signedInAs(
  app: INestApplication,
  current: () => { id: string; role: Role } | null,
): (req: Request, res: Response, next: NextFunction) => void {
  const tokens = app.get(AccessTokens);
  return (req, _res, next) => {
    const user = current();
    if (!user || req.headers.authorization) return next();
    tokens.sign({ userId: user.id, role: user.role }).then((token) => {
      req.headers.authorization = `Bearer ${token}`;
      next();
    }, next);
  };
}
