import { cloneElement, Fragment, type ReactElement, type ReactNode } from "react";

import type { Locale } from "../config";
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
import type { Pair } from "./define";
import { en } from "./en";

/** Every area dictionary; their keys never overlap (each area has its own prefix). */
const areas = {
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

export type MessageKey = keyof typeof en | keyof typeof areas;
/** The home page and site chrome dictionary (en.ts / de.ts): every English key, translated. */
export type Messages = Record<keyof typeof en, string>;
export type Vars = Record<string, string | number>;

const pick = (index: 0 | 1) =>
  Object.fromEntries(
    Object.entries(areas as Record<string, Pair>).map(([key, pair]) => [key, pair[index]]),
  );

const dictionaries: Record<Locale, Record<string, string>> = {
  en: { ...en, ...pick(0) },
  de: { ...de, ...pick(1) },
};

/** The string for `key` in `lang`, with `{name}` placeholders filled from `vars`. */
export function translate(lang: Locale, key: MessageKey, vars?: Vars): string {
  const text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** True when `key` names a message (for keys built at runtime, like `genre.${slug}`). */
export const hasMessage = (key: string): key is MessageKey => key in dictionaries.en;

/** A genre's name in `lang`: the shop's translation when it has one, else `fallback`. */
export function genreNameIn(lang: Locale, slug: string, fallback: string): string {
  const key = `genre.${slug}`;
  return hasMessage(key) ? translate(lang, key) : fallback;
}

/** For server code that knows its language (metadata, emails, route handlers). */
export const getT =
  (lang: Locale) =>
  (key: MessageKey, vars?: Vars): string =>
    translate(lang, key, vars);

export type TFunction = ReturnType<typeof getT>;

/** Elements for the `<tag>…</tag>` parts of a message (see `richText`). */
export type RichTags = Record<string, ReactElement | ((chunk: string) => ReactNode)>;

/**
 * "<link>Sign in</link> to review" → ["", <a>Sign in</a>, " to review"]: each tagged part
 * becomes its element with the text inside (an element is cloned, a function is called).
 */
export function richText(text: string, tags: RichTags): ReactNode {
  const parts: ReactNode[] = [];
  const pattern = /<(\w+)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, name = "", chunk = ""] = match;
    parts.push(text.slice(last, match.index));
    const tag = tags[name];
    if (!tag) parts.push(chunk);
    else if (typeof tag === "function")
      parts.push(<Fragment key={parts.length}>{tag(chunk)}</Fragment>);
    else parts.push(cloneElement(tag, { key: parts.length }, chunk));
    last = match.index + whole.length;
  }
  parts.push(text.slice(last));
  return parts;
}
