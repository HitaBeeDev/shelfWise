import type { Locale } from "../config/config.types";
import { account } from "./areas/account";
import { auth } from "./areas/auth";
import { book } from "./areas/book";
import { cart } from "./areas/cart";
import { catalog } from "./areas/catalog";
import { catalogSearch } from "./areas/catalog-search";
import { checkout } from "./areas/checkout";
import { common } from "./areas/common";
import { home } from "./areas/home";
import { legal } from "./areas/legal";
import { payment } from "./areas/payment";
import { shelf } from "./areas/shelf";
import { shop } from "./areas/shop";
import { support } from "./areas/support";
import { de } from "./de";
import { en } from "./en";
import { pick } from "./pick";

/** Every area dictionary; their keys never overlap (each area has its own prefix). */
export const areas = {
  ...account,
  ...auth,
  ...book,
  ...cart,
  ...catalog,
  ...catalogSearch,
  ...checkout,
  ...common,
  ...home,
  ...legal,
  ...payment,
  ...shelf,
  ...shop,
  ...support,
};

export const dictionaries: Record<Locale, Record<string, string>> = {
  en: { ...en, ...pick(0) },
  de: { ...de, ...pick(1) },
};
