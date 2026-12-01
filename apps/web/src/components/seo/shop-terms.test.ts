import type { BookDetail } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { bookGraph } from "@/components/shop/book/BookJsonLd";

import { merchantReturnPolicy, shippingDetails } from "./shop-terms";

describe("shippingDetails", () => {
  it("prices standard and express for each country, by the checkout's rule", () => {
    const cheap = shippingDetails(1200);
    expect(cheap).toHaveLength(6); // DE, AT, CH × standard, express
    const de = cheap.filter((d) => d.shippingDestination.addressCountry === "DE");
    expect(de.map((d) => [d.shippingLabel, d.shippingRate.value])).toEqual([
      ["Standard", "3.95"],
      ["Express", "7.95"],
    ]);
    expect(de[0]!.deliveryTime.transitTime).toMatchObject({ minValue: 2, maxValue: 4 });
  });

  it("standard is free from €25", () => {
    const standard = shippingDetails(2500).find((d) => d.shippingLabel === "Standard");
    expect(standard?.shippingRate.value).toBe("0.00");
  });
});

describe("merchantReturnPolicy", () => {
  it("is the 14-day withdrawal, by post, linked in the page's language", () => {
    expect(merchantReturnPolicy("de")).toMatchObject({
      merchantReturnDays: 14,
      applicableCountry: ["DE", "AT", "CH"],
      merchantReturnLink: expect.stringMatching(/\/de\/widerruf$/) as unknown,
    });
  });
});

describe("book offer", () => {
  it("carries the shipping details and return policy", () => {
    const book = {
      slug: "a-book",
      title: "A Book",
      authors: [],
      isbn: "9780000000000",
      format: "PAPERBACK",
      pages: 200,
      language: "en",
      publishedYear: 2020,
      publisher: "P",
      genre: { slug: "fantasy", name: "Fantasy" },
      priceCents: 1200,
      stock: 3,
      ratingCount: 0,
      coverId: null,
      coverUrl: null,
    } as unknown as BookDetail;
    const { offers } = bookGraph(book, "en");
    expect(offers.shippingDetails).toHaveLength(6);
    expect(offers.hasMerchantReturnPolicy.merchantReturnDays).toBe(14);
  });
});
