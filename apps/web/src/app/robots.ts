import type { MetadataRoute } from "next";

import { LOCALES } from "@/i18n/config/config.constants";
import { localizeHref } from "@/i18n/config/localize-href";
import { BLOCKED_BOTS } from "@/lib/blocked-bots";
import { SITE_URL } from "@/lib/env";

/**
 * Search, cart, checkout, sign-in and shared wishlists aren't blocked on purpose: they send
 * `noindex`, which a crawler only sees if it may fetch the page.
 */
const PRIVATE_SHOP_PATHS = ["/account", "/tracking/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: [...BLOCKED_BOTS], disallow: "/" },
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/invoice/",
          ...LOCALES.flatMap((lang) => PRIVATE_SHOP_PATHS.map((path) => localizeHref(path, lang))),
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
