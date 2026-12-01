import {
  BOOK_VAT_RATE_BPS,
  DELIVERY_POINT_LABEL,
  SHIPPING,
  SHIPPING_COUNTRIES,
} from "@shelfwise/shared";

import { RETURN_POSTAGE, WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { localizeHref } from "@/i18n/config";

import { API_ORIGIN, SITE_URL } from "./env";
import { routes } from "./routes";

const euros = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const url = (path: string) => `${SITE_URL}${path}`;

/**
 * ★ /llms.txt (CHECKLIST §3.2): the shop in plain Markdown for language models and agents,
 * after llmstxt.org: what it sells, how to search it, where it ships and for how much,
 * returns, and the API docs. Every fact comes from the constants the shop itself uses,
 * so it can't drift from the checkout. Pure, for tests.
 */
export function llmsTxt(): string {
  const countries = SHIPPING_COUNTRIES.map((c) => c.name).join(", ");
  const vat = BOOK_VAT_RATE_BPS / 100;
  return `# Shelfwise

> An online bookshop for English and German books (paperback and hardcover), shipping to ${countries}. A portfolio demo: payments are simulated, no real money moves and no books are shipped.

Prices are in euros and include ${vat}% VAT. German fixed book prices (Buchpreisbindung) apply, so discounts only ever touch shipping. The site is in English and in German (every page also under \`/de\`).

## Browse and search

- [All books](${url(routes.books())}): the catalog; \`/books/{genre}\` for one genre, filters in the query string
- [Search](${url("/search?q=")}): \`/search?q={query}\` takes plain words ("a cosy mystery set in Scotland"), titles, authors or an ISBN
- [German site](${url(localizeHref(routes.home(), "de"))})
- [Sitemap](${url("/sitemap.xml")}): every book, author, series and collection page

## Buying

- Shipping to ${countries}, same rates everywhere: Standard ${euros(SHIPPING.STANDARD.cents)} (${SHIPPING.STANDARD.days}, free from ${euros(SHIPPING.STANDARD.freeFromCents)}), Express ${euros(SHIPPING.EXPRESS.cents)} (${SHIPPING.EXPRESS.days})
- In Germany, delivery to a DHL ${DELIVERY_POINT_LABEL.PACKSTATION} or ${DELIVERY_POINT_LABEL.POSTFILIALE} (standard shipping only)
- Guests can check out; an account is optional
- Gift cards: [${url(routes.giftCards())}](${url(routes.giftCards())})
- [Prices and shipping](${url(routes.prices())})

## Returns

- ${WITHDRAWAL_DAYS} days to withdraw from a purchase without giving a reason, counted from delivery
- ${RETURN_POSTAGE === "customer" ? "The customer pays the return postage; everything else is refunded, including the original standard shipping" : "Returns are free; everything is refunded, including the original standard shipping"}
- [Right of withdrawal (Widerrufsbelehrung)](${url(routes.withdrawal())})

## API

- [API documentation (OpenAPI)](${API_ORIGIN}/docs): catalog, search, book and series endpoints are public and need no key
- Base URL: ${API_ORIGIN}/api/v1

## Optional

- [Contact](${url(routes.support())})
- [Privacy policy](${url(routes.privacy())})
- [Legal notice (Impressum)](${url(routes.impressum())})
`;
}
