import {
  adminBookSchema,
  bookInputSchema,
  bookUpdateInputSchema,
  productSchema,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { bookFormSchema } from "./book-form/book-form-schema";
import { EMPTY_BOOK_FORM } from "./book-form/empty-book-form";

/**
 * Buchpreisbindung: a new book has one fixed price, so there is no sale price, discount
 * or "was" price anywhere a book is created, edited or shown. This fails the day one is
 * added. If the law or the shop changes, talk to whoever owns DECISIONS D6 first.
 */
const DISCOUNT = /sale|discount|reduced|compare|original|was|rrp|uvp|strike|promo|offer/i;

const fieldsOf = (schema: { shape: Record<string, unknown> }) => Object.keys(schema.shape);

describe("fixed book price (Buchpreisbindung)", () => {
  it("has no discount field in the API's book schemas", () => {
    for (const schema of [bookInputSchema, bookUpdateInputSchema, adminBookSchema, productSchema]) {
      expect(fieldsOf(schema).filter((k) => DISCOUNT.test(k))).toEqual([]);
    }
  });

  it("has no discount field in the admin book form", () => {
    expect(Object.keys(EMPTY_BOOK_FORM).filter((k) => DISCOUNT.test(k))).toEqual([]);
  });

  it("drops a discount the form or a client tries to send", () => {
    const parsed = bookInputSchema.parse({
      ...bookFormSchema.parse({
        ...EMPTY_BOOK_FORM,
        isbn: "9783161484100",
        title: "Ein Buch",
        description: "Text.",
        authors: [{ authorId: "aut_1", name: "A", role: "AUTHOR" }],
        pages: "100",
        publishedYear: "2024",
        publisher: "Verlag",
        genreId: "gen_1",
        price: "20,00",
      }),
      salePriceCents: 1500,
      discountPercent: 25,
    });
    expect(parsed).not.toHaveProperty("salePriceCents");
    expect(parsed).not.toHaveProperty("discountPercent");
    expect(parsed.priceCents).toBe(2000);
  });
});
