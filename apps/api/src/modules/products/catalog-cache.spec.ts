import { bookListQuerySchema } from "@shelfwise/shared";

import { bookListCacheKey } from "./catalog-cache.js";

const key = (query: Record<string, string>) => bookListCacheKey(bookListQuerySchema.parse(query));

describe("book list cache key", () => {
  it("is one key per meaning: defaults, coercion, field order, inStock default", () => {
    const plain = key({});
    expect(key({ page: "1", sort: "relevance" })).toBe(plain);
    expect(key({ inStock: "true" })).toBe(plain);
    expect(key({ limit: "24" })).toBe(plain);
    expect(key({ genre: "krimi", priceMaxCents: "1500" })).toBe(
      key({ priceMaxCents: "1500", genre: "krimi" }),
    );
  });

  it("differs whenever the result can differ", () => {
    const keys = [
      key({}),
      key({ page: "2" }),
      key({ inStock: "false" }),
      key({ genre: "krimi" }),
      key({ sort: "price_asc" }),
      key({ priceMaxCents: "1500" }),
      key({ priceMaxCents: "1501" }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys[0]).toMatch(/^cache:v1:books:[0-9a-f]{10}:[0-9a-f]{64}$/);
  });
});
