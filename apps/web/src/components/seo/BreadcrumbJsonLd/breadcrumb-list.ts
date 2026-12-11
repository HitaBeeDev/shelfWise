import { type Locale } from "@/i18n/config/config.types";
import { localizeHref } from "@/i18n/config/localize-href";
import { SITE_URL } from "@/lib/env";

import { Crumb } from "./BreadcrumbJsonLd.types";

/**
 * So search results show the trail instead of a bare URL.
 */
export function breadcrumbList(crumbs: Crumb[], lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: `${SITE_URL}${localizeHref(crumb.path, lang)}`,
    })),
  };
}
