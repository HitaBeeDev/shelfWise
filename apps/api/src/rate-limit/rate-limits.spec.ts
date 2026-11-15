import { API_PREFIX, contract, type EndpointName } from "@shelfwise/shared";

import { EXEMPT_ROUTES, ROUTE_TIERS, tierFor } from "./rate-limits.js";

const tierOfName = (name: EndpointName) => {
  const def = contract[name] as { method: string; path: string };
  return tierFor(def.method, `${API_PREFIX}${def.path}`);
};

describe("rate limit tiers", () => {
  it("★ put every auth route that takes a password, a token or sends email in the auth tier", () => {
    for (const name of [
      "auth.register",
      "auth.login",
      "auth.verifyEmail",
      "auth.resendVerification",
      "auth.forgotPassword",
      "auth.resetPassword",
      "account.changePassword",
    ] as const) {
      expect(tierOfName(name), name).toBe("auth");
    }
  });

  it("limit search queries and checkout tightly, clicks and catalog reads loosely", () => {
    expect(tierOfName("search.query")).toBe("search");
    expect(tierOfName("checkout.create")).toBe("checkout");
    expect(tierOfName("search.click")).toBe("default");
    expect(tierOfName("books.get")).toBe("default");
    expect(tierOfName("auth.refresh")).toBe("default");
  });

  it("exempt the Stripe webhook and the health checks", () => {
    for (const name of EXEMPT_ROUTES) expect(tierOfName(name), name).toBeNull();
  });

  it("resolve Express route patterns with parameters", () => {
    expect(tierFor("get", `${API_PREFIX}/books/:slug`)).toBe("default");
    expect(tierFor("POST", `${API_PREFIX}/checkout`)).toBe("checkout");
  });

  it("give a route outside the contract the default tier", () => {
    expect(tierFor("GET", "/not/in/contract")).toBe("default");
  });

  it("give every contract route a tier or an exemption", () => {
    for (const name of Object.keys(contract) as EndpointName[]) {
      const tier = tierOfName(name);
      if (EXEMPT_ROUTES.includes(name)) expect(tier).toBeNull();
      else expect(tier).toBe(ROUTE_TIERS[name] ?? "default");
    }
  });
});
