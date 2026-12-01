import { describe, expect, it } from "vitest";

import { ACCOUNT_LINKS, isActiveLink } from "./AccountNav";

describe("AccountNav: the current section", () => {
  const active = (pathname: string) =>
    ACCOUNT_LINKS.filter((l) => isActiveLink(l.href, pathname)).map((l) => l.href);

  it("marks exactly one tab, the overview only on /account itself", () => {
    expect(active("/account")).toEqual(["/account"]);
    expect(active("/account/orders")).toEqual(["/account/orders"]);
    expect(active("/account/orders/SW-2026-000123/return")).toEqual(["/account/orders"]);
    expect(active("/account/gift-cards")).toEqual(["/account/gift-cards"]);
  });
});
