import { describe, expect, it } from "vitest";

import { orderListHref } from "./order-list-href";
import { parseOrderFilters } from "./parse-order-filters";

describe("order filters in the URL", () => {
  it("keep valid values and drop the rest", () => {
    expect(
      parseOrderFilters({ q: "  Dune ", status: "SHIPPED", from: "2026-01-01", to: "nope" }),
    ).toEqual({ q: "Dune", status: "SHIPPED", from: "2026-01-01" });
    expect(parseOrderFilters({ status: "LOST" })).toEqual({});
  });

  it("round-trip through the link, page 1 left out", () => {
    const filters = { q: "SW-2026", status: "DELIVERED" as const };
    expect(orderListHref(filters)).toBe("/account/orders?q=SW-2026&status=DELIVERED");
    expect(orderListHref(filters, 3)).toBe("/account/orders?q=SW-2026&status=DELIVERED&page=3");
    expect(orderListHref({})).toBe("/account/orders");
  });
});
