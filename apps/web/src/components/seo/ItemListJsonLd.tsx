import type { Locale } from "@/i18n/config";
import { routes } from "@/lib/routes";

import { JsonLd } from "./JsonLd";
import { at } from "./shop-terms";

interface ListedBook {
  slug: string;
  title: string;
}

/**
 * `offset` keeps positions running on across pages.
 */
export function itemList({
  name,
  path,
  books,
  lang,
  offset = 0,
  total,
}: {
  name: string;
  path: string;
  books: ListedBook[];
  lang: Locale;
  offset?: number;
  total?: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: at(path, lang),
    numberOfItems: total ?? books.length,
    itemListOrder: "https://schema.org/ItemListUnordered",
    itemListElement: books.map((book, i) => ({
      "@type": "ListItem",
      position: offset + i + 1,
      url: at(routes.book(book.slug), lang),
      name: book.title,
    })),
  };
}

export function ItemListJsonLd(props: Parameters<typeof itemList>[0]) {
  return <JsonLd data={itemList(props)} />;
}
