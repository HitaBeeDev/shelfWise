import { describe, expect, it } from "vitest";

import { EMPTY_BOOK_FORM } from "./empty-book-form";
import { fillFromLookup } from "./fill-from-lookup";
import { listFields } from "./list-fields";

describe("fillFromLookup", () => {
  const lookup = {
    title: "Der Winterkrimi",
    subtitle: null,
    pages: 312,
    publishedYear: 2024,
    publisher: "Kiepenheuer",
    coverId: 12345,
    authorNames: ["Anna Berg"],
    description: "Ein Mord im Schnee.",
  };

  it("fills empty fields and the cover of a new book", () => {
    expect(fillFromLookup(EMPTY_BOOK_FORM, lookup)).toEqual({
      patch: {
        title: "Der Winterkrimi",
        pages: "312",
        publishedYear: "2024",
        publisher: "Kiepenheuer",
        description: "Ein Mord im Schnee.",
        coverId: 12345,
      },
      filled: ["title", "description", "pages", "publishedYear", "publisher", "coverId"],
      kept: [],
    });
  });

  it("never overwrites what the admin typed", () => {
    const result = fillFromLookup(
      { ...EMPTY_BOOK_FORM, title: "Mein Titel", pages: "300", coverId: 999 },
      lookup,
    );
    expect(result.patch).not.toHaveProperty("title");
    expect(result.patch).not.toHaveProperty("pages");
    expect(result.patch).not.toHaveProperty("coverId");
    expect(result.kept).toEqual(["title", "pages", "coverId"]);
  });

  it("reads as a sentence", () => {
    expect(listFields(["title", "publishedYear", "coverId"])).toBe("title, year and cover");
    expect(listFields(["pages"])).toBe("pages");
  });
});
