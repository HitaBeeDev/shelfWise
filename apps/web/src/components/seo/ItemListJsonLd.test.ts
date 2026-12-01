import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { itemList } from "./ItemListJsonLd";

describe("itemList", () => {
  it("lists the books in order, positions running on across pages", () => {
    const list = itemList({
      name: "Fantasy",
      path: "/books/fantasy",
      lang: "de",
      books: [
        { slug: "a", title: "A" },
        { slug: "b", title: "B" },
      ],
      offset: 24,
      total: 40,
    });
    expect(list).toMatchObject({
      "@type": "ItemList",
      name: "Fantasy",
      url: `${SITE_URL}/de/books/fantasy`,
      numberOfItems: 40,
    });
    expect(list.itemListElement).toEqual([
      { "@type": "ListItem", position: 25, url: `${SITE_URL}/de/book/a`, name: "A" },
      { "@type": "ListItem", position: 26, url: `${SITE_URL}/de/book/b`, name: "B" },
    ]);
  });

  it("counts a collection's books when no total is given", () => {
    const list = itemList({
      name: "Staff picks",
      path: "/collections/x",
      lang: "en",
      books: [{ slug: "a", title: "A" }],
    });
    expect(list.numberOfItems).toBe(1);
    expect(list.itemListElement[0]?.position).toBe(1);
  });
});
