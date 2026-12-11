import { account } from "./areas/account";
import { auth } from "./areas/auth";
import { book } from "./areas/book";
import { cart } from "./areas/cart";
import { catalog } from "./areas/catalog";
import { catalogSearch } from "./areas/catalog-search";
import { checkout } from "./areas/checkout";
import { common } from "./areas/common";
import { legal } from "./areas/legal";
import { payment } from "./areas/payment";
import { shelf } from "./areas/shelf";
import { shop } from "./areas/shop";
import { support } from "./areas/support";

export const AREAS = {
  account,
  auth,
  book,
  cart,
  catalog,
  catalogSearch,
  checkout,
  common,
  legal,
  payment,
  shelf,
  shop,
  support,
};

/** `{name}` placeholders and `<tag>` names, sorted, so both languages can be compared. */
export const slots = (text: string) =>
  [...text.matchAll(/\{(\w+)\}|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort();
