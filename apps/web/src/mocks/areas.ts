import { API_PREFIX, contract, type EndpointDef, type EndpointName } from "@shelfwise/shared";

/**
 * ★ Switching the mocks off one area at a time (CHECKLIST 18). The mock server forwards
 * the areas named in `MOCK_REAL_AREAS` to the real API and keeps mocking the rest, so the
 * website can be checked against real data step by step:
 *
 *   MOCK_REAL_AREAS=catalog pnpm dev:mock
 *   MOCK_REAL_AREAS=catalog,search pnpm dev:mock
 *   …
 *
 * Areas go real in this order only (each builds on the ones before). The last step, the
 * live feed, is no mock at all: `pnpm dev`.
 */
export const AREA_ORDER = [
  "catalog",
  "search",
  "auth",
  "cart",
  "checkout",
  "orders",
  "admin",
] as const;
export type MockArea = (typeof AREA_ORDER)[number];

/** Contract route group (the part of the name before the dot) → area. */
const GROUP_AREA: Record<string, MockArea> = {
  books: "catalog",
  authors: "catalog",
  genres: "catalog",
  search: "search",
  auth: "auth",
  account: "auth",
  cart: "cart",
  checkout: "checkout",
  payments: "checkout",
  orders: "orders",
  admin: "admin",
};

export class MockAreasError extends Error {}

/**
 * `"catalog,search"` → the set of real areas. Refuses unknown areas and any list that
 * skips one: `"search"` without `catalog` would check search against a mocked catalog.
 */
export function parseRealAreas(value: string | undefined): ReadonlySet<MockArea> {
  const names = (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const name of names) {
    if (!(AREA_ORDER as readonly string[]).includes(name)) {
      throw new MockAreasError(
        `MOCK_REAL_AREAS: unknown area "${name}" (areas, in order: ${AREA_ORDER.join(", ")})`,
      );
    }
  }
  const expected = AREA_ORDER.slice(0, names.length);
  if (names.some((name, i) => name !== expected[i])) {
    throw new MockAreasError(
      `MOCK_REAL_AREAS must switch areas off in order: ${expected.join(",") || "(none)"}, not ${names.join(",")}`,
    );
  }
  return new Set(names as MockArea[]);
}

type Route = { name: EndpointName; def: EndpointDef; pattern: RegExp };

const ROUTES: Route[] = (Object.entries(contract) as [EndpointName, EndpointDef][]).map(
  ([name, def]) => ({
    name,
    def,
    pattern: new RegExp(`^${API_PREFIX}${def.path.replace(/:\w+/g, "[^/]+")}/?$`),
  }),
);

/** The contract route a request is for, or null (control routes, unknown paths). */
export function routeFor(method: string, pathname: string): Route | null {
  return (
    ROUTES.find((r) => r.def.method === method.toUpperCase() && r.pattern.test(pathname)) ?? null
  );
}

/**
 * Routes the API doesn't serve yet although their area is real: they stay mocked so the
 * website keeps working, and the mock server lists them at startup. Each names the
 * CHECKLIST item that builds it; delete the entry when it lands.
 */
export const NOT_IN_API_YET: Partial<Record<EndpointName, string>> = {
  "search.suggest": "CHECKLIST: `GET /search/suggest` implemented in the API",
};

/** The still-mocked routes of the real areas, for the startup log. */
export function stillMocked(real: ReadonlySet<MockArea>): EndpointName[] {
  return (Object.keys(NOT_IN_API_YET) as EndpointName[]).filter((name) => {
    const area = GROUP_AREA[name.split(".")[0]!];
    return area !== undefined && real.has(area);
  });
}

/** Routes that only work for a signed-in user (a mocked session means nothing to the API). */
const NEEDS_USER = new Set<EndpointDef["auth"]>(["user", "admin", "refresh-cookie"]);

/**
 * Whether the real API answers this request. A route goes real with its area, except one
 * that needs a signed-in user, which waits for `auth` too: a user signed in on the mock
 * would get 401s from the API (writing a review, notify-me in the catalog).
 */
export function servedByRealApi(
  method: string,
  pathname: string,
  real: ReadonlySet<MockArea>,
): boolean {
  const route = routeFor(method, pathname);
  if (!route || route.name in NOT_IN_API_YET) return false;
  const area = GROUP_AREA[route.name.split(".")[0]!];
  if (!area || !real.has(area)) return false;
  return !NEEDS_USER.has(route.def.auth) || real.has("auth");
}
