import type { Locale } from "@/i18n/config";
import { routes } from "@/lib/routes";

import { JsonLd } from "./JsonLd";
import { at } from "./shop-terms";

interface ListedBook {
  slug: string;
  title: string;
}

/**
 * schema.org `ItemList` of the books a genre or collection page shows (CHECKLIST: SEO),
 * in their order, each pointing at its book page. `offset`: how many came before (page 2
 * of a genre starts at 25), so positions run on across pages. Pure, for tests.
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
  /** All books in the list, when the page shows only some. */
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
