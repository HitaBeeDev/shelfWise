import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { breadcrumbList } from "./BreadcrumbJsonLd";

const crumbs = [
  { name: "Books", path: "/books" },
  { name: "Fantasy", path: "/books/fantasy" },
  { name: "The Left Hand of Darkness", path: "/book/the-left-hand-of-darkness" },
];

describe("breadcrumbList", () => {
  it("numbers the crumbs from 1 with absolute URLs", () => {
    expect(breadcrumbList(crumbs, "en")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Books", item: `${SITE_URL}/books` },
        { "@type": "ListItem", position: 2, name: "Fantasy", item: `${SITE_URL}/books/fantasy` },
        {
          "@type": "ListItem",
          position: 3,
          name: "The Left Hand of Darkness",
          item: `${SITE_URL}/book/the-left-hand-of-darkness`,
        },
      ],
    });
  });

  it("points a German page's crumbs at German pages", () => {
    const items = breadcrumbList(crumbs, "de").itemListElement.map((i) => i.item);
    expect(items).toEqual([
      `${SITE_URL}/de/books`,
      `${SITE_URL}/de/books/fantasy`,
      `${SITE_URL}/de/book/the-left-hand-of-darkness`,
    ]);
  });
});
