import { type Locale, localizeHref } from "@/i18n/config";
import { SITE_URL } from "@/lib/env";

import { JsonLd } from "./JsonLd";

export interface Crumb {
  name: string;
  /** The English path ("/books/fantasy"); made absolute in the page's language. */
  path: string;
}

/**
 * schema.org `BreadcrumbList` for the trail a page shows (CHECKLIST: SEO), so search
 * results can show "Shelfwise › Books › Fantasy" instead of a bare URL. The crumbs are
 * the visible ones, in the page's language. Pure, for tests.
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

export function BreadcrumbJsonLd({ crumbs, lang }: { crumbs: Crumb[]; lang: Locale }) {
  return <JsonLd data={breadcrumbList(crumbs, lang)} />;
}
