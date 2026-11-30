import type { MetadataRoute } from "next";

import { LOCALES, localizeHref } from "@/i18n/config";
import { SITE_URL } from "@/lib/env";

/**
 * Shop areas with nothing to index: per-person pages behind sign-in (account) or a
 * private number (tracking). Blocked in both languages.
 *
 * Not blocked, on purpose: search, cart, checkout, sign-in and shared wishlists. They send
 * `noindex` themselves, and a crawler only sees that if it may fetch the page; blocked,
 * their URLs could still be indexed from links.
 */
const PRIVATE_SHOP_PATHS = ["/account", "/tracking/"];

/** /robots.txt: everything public is open, the sitemap lists it. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/invoice/",
        ...LOCALES.flatMap((lang) => PRIVATE_SHOP_PATHS.map((path) => localizeHref(path, lang))),
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
