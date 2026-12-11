import { describe, expect, it } from "vitest";

import { adminOrdersHref } from "./admin-orders-href";
import { readAdminOrdersView } from "./read-admin-orders-view";

const read = (search: string) => readAdminOrdersView(new URLSearchParams(search));

describe("readAdminOrdersView", () => {
  it("reads valid filters and the open order", () => {
    expect(
      read("status=PAID&from=2026-10-01&to=2026-10-31&q=%20anna%20&page=3&order=ord_1"),
    ).toEqual({
      query: {
        status: "PAID",
        from: "2026-10-01",
        to: "2026-10-31",
        q: "anna",
        page: 3,
        limit: 20,
      },
      orderId: "ord_1",
    });
  });

  it("drops invalid values instead of failing", () => {
    expect(read("status=LOST&from=yesterday&page=-2&q=%20%20").query).toEqual({
      status: undefined,
      from: undefined,
      to: undefined,
      q: undefined,
      page: 1,
      limit: 20,
    });
  });
});

describe("adminOrdersHref", () => {
  const current = new URLSearchParams("status=PAID&page=4");

  it("resets the page when a filter changes", () => {
    expect(adminOrdersHref(current, { q: "SW-1" })).toBe("/admin/orders?status=PAID&q=SW-1");
  });

  it("keeps the page when only the drawer opens", () => {
    expect(adminOrdersHref(current, { order: "ord_9" })).toBe(
      "/admin/orders?status=PAID&page=4&order=ord_9",
    );
  });

  it("removes cleared keys", () => {
    expect(adminOrdersHref(current, { status: undefined, page: "1" })).toBe("/admin/orders");
  });
});
