import { API_PREFIX, contract, type EndpointDef, type EndpointName } from "@shelfwise/shared";
import type { Request } from "express";

const byRoute = new Map(
  (Object.entries(contract) as [EndpointName, EndpointDef][]).map(([name, def]) => [
    `${def.method} ${API_PREFIX}${def.path}`,
    { name, def },
  ]),
);

/**
 * The contract entry for a matched route: method + the route pattern Express matched
 * (`GET /api/v1/books/:slug`). Null for routes outside the contract (Bull Board, Swagger),
 * which aren't Nest controllers anyway. Used by the guards that act on the contract's
 * metadata: auth (`auth` level) and rate limits.
 */
export function contractRouteFor(
  method: string,
  routePath: string,
): { name: EndpointName; def: EndpointDef } | null {
  return byRoute.get(`${method.toUpperCase()} ${routePath}`) ?? null;
}

/** The same, for a request whose route Express has matched. */
export function contractRouteOf(req: Request): { name: EndpointName; def: EndpointDef } | null {
  const path = (req.route as { path?: string } | undefined)?.path;
  return path ? contractRouteFor(req.method, path) : null;
}
