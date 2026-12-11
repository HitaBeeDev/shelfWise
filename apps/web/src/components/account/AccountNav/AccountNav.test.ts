import { describe, expect, it } from "vitest";

import { ACCOUNT_LINKS } from "./ACCOUNT_LINKS";
import { ACCOUNT_GROUPS } from "./AccountNav.constants";
import { isActiveLink } from "./is-active-link";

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

describe("AccountNav: groups", () => {
  it("puts every section in exactly one group, the overview first on its own", () => {
    expect(ACCOUNT_GROUPS[0]).toMatchObject({ label: null, links: [{ href: "/account" }] });
    expect(ACCOUNT_GROUPS.slice(1).map((g) => g.label)).toEqual([
      "accountNav.group.shopping",
      "accountNav.group.library",
      "accountNav.group.settings",
    ]);
    const hrefs = ACCOUNT_LINKS.map((l) => l.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toHaveLength(11);
  });
});
