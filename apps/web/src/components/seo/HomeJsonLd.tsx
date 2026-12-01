import { SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { type Locale, localizeHref } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { SITE_URL } from "@/lib/env";
import { routes } from "@/lib/routes";

import { JsonLd } from "./JsonLd";

const SITE_NAME = "Shelfwise";

/** Absolute URL of a page in `lang` ("/search" → "https://…/de/search"). */
const at = (path: string, lang: Locale) => `${SITE_URL}${localizeHref(path, lang)}`;

/**
 * ★ The home page's schema.org graph (CHECKLIST: SEO): the `WebSite` with its
 * `SearchAction` (`/search?q=…`, so search engines can offer the shop's search box), and
 * the shop as an `Organization` / `OnlineStore`: where it ships and its return policy,
 * from the same constants as the shipping and withdrawal pages.
 *
 * Online only, so not `BookStore` (a `LocalBusiness`: a shop with a street address). No
 * address or email either: the operator's details are a private person's, kept to the
 * Impressum. Pure, for tests.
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
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: SHIPPING_COUNTRIES.map((c) => c.code),
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: WITHDRAWAL_DAYS,
          returnMethod: "https://schema.org/ReturnByMail",
          returnFees:
            RETURN_POSTAGE === "customer"
              ? "https://schema.org/ReturnShippingFees"
              : "https://schema.org/FreeReturn",
          merchantReturnLink: at(routes.withdrawal(), lang),
        },
      },
    ],
  };
}

export function HomeJsonLd({ lang }: { lang: Locale }) {
  return <JsonLd data={homeGraph(lang)} />;
}
