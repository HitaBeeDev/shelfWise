import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookSeed } from "@shelfwise/shared";

import { applyCreditFixes, CREDIT_FIXES } from "./credit-fixes.ts";

const book = (isbn: string): BookSeed =>
  ({
    isbn,
    title: "1984",
    subtitle: null,
    authors: [{ name: "Michael Dean", openLibraryKey: "OL4758538A", role: "AUTHOR" }],
  }) as BookSeed;

describe("applyCreditFixes", () => {
  it("credits Orwell for the 1984 graded reader and names the adapter in the subtitle", () => {
    const { books, fixed } = applyCreditFixes([book("9780582777316")]);
    assert.deepEqual(books[0]!.authors, [
      { name: "George Orwell", openLibraryKey: "OL118077A", role: "AUTHOR" },
    ]);
    assert.equal(books[0]!.subtitle, "Retold by Michael Dean");
    assert.deepEqual(fixed, ["9780582777316"]);
  });

  it("gives the English edition of We its English title, keeping its credits", () => {
    const { books } = applyCreditFixes([{ ...book("9780140185850"), title: "Мы" }]);
    assert.equal(books[0]!.title, "We");
    assert.deepEqual(books[0]!.authors, book("9780140185850").authors);
  });

  it("leaves every other book as it is", () => {
    const other = book("9780000000002");
    const { books, fixed } = applyCreditFixes([other]);
    assert.equal(books[0], other);
    assert.deepEqual(fixed, []);
  });

  it("explains every fix", () => {
    for (const fix of Object.values(CREDIT_FIXES)) assert.ok(fix.reason.length > 20);
  });
});
