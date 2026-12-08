import { API_PREFIX, contract, type EndpointDef, type EndpointName } from "@shelfwise/shared";
import type { Request } from "express";

const byRoute = new Map(
  (Object.entries(contract) as [EndpointName, EndpointDef][]).map(([name, def]) => [
    `${def.method} ${API_PREFIX}${def.path}`,
    { name, def },
  ]),
);

/**
 * Looked up from the method and the route pattern Express matched. Null for routes outside
 * the contract (Bull Board, Swagger). Used by the auth and rate-limit guards.
 */
export function contractRouteFor(
  method: string,
  routePath: string,
): { name: EndpointName; def: EndpointDef } | null {
  return byRoute.get(`${method.toUpperCase()} ${routePath}`) ?? null;
}

export function contractRouteOf(req: Request): { name: EndpointName; def: EndpointDef } | null {
  const path = (req.route as { path?: string } | undefined)?.path;
  return path ? contractRouteFor(req.method, path) : null;
}
