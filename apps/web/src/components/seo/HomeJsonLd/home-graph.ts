import { SHIPPING_COUNTRIES } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { SITE_URL } from "@/lib/env";
import { routes } from "@/lib/routes";

import { at } from "../shop-terms/at";
import { merchantReturnPolicy } from "../shop-terms/merchant-return-policy";

export const SITE_NAME = "Shelfwise";

/**
 * Not `BookStore`, which is a `LocalBusiness` with a street address. No address or email:
 * the operator is a private person, kept to the Impressum.
 */
export function homeGraph(lang: Locale) {
  const t = getT(lang);
  const organization = `${SITE_URL}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: at(routes.home(), lang),
        name: SITE_NAME,
        description: t("site.description"),
        inLanguage: lang,
        publisher: { "@id": organization },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            // Built by hand: routes.search() would encode the braces.
            urlTemplate: `${at("/search", lang)}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": ["Organization", "OnlineStore"],
        "@id": organization,
        name: SITE_NAME,
        url: at(routes.home(), lang),
        description: t("site.description"),
        image: `${SITE_URL}/og/${lang}.png`,
        areaServed: SHIPPING_COUNTRIES.map((c) => ({ "@type": "Country", name: c.code })),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          url: at(routes.support(), lang),
          availableLanguage: ["en", "de"],
        },
        hasMerchantReturnPolicy: merchantReturnPolicy(),
      },
    ],
  };
}
