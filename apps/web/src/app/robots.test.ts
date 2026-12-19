import { describe, expect, it } from "vitest";

import { BLOCKED_BOTS } from "@/lib/blocked-bots";

import robots from "./robots";

describe("robots.txt", () => {
  const { rules, sitemap } = robots();
  const all = [rules].flat();
  const disallow = [all.find((r) => r.userAgent === "*")?.disallow ?? []].flat();

  it("asks AI and SEO crawlers to stay away from everything", () => {
    expect(all).toContainEqual({ userAgent: [...BLOCKED_BOTS], disallow: "/" });
  });

  it("blocks the admin, the API and private shop areas in both languages", () => {
    expect(disallow).toEqual(
      expect.arrayContaining([
        "/admin",
        "/api/",
        "/invoice/",
        "/account",
        "/de/account",
        "/tracking/",
        "/de/tracking/",
      ]),
    );
  });

  it("keeps noindex pages crawlable, so their noindex is seen", () => {
    for (const path of ["/search", "/cart", "/checkout", "/auth", "/wishlists"]) {
      expect(disallow.some((d) => path.startsWith(d) || `/de${path}`.startsWith(d))).toBe(false);
    }
  });

  it("points to the sitemap", () => {
    expect(sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
