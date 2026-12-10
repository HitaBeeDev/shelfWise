import { normalizeResult } from "../normalize.js";
import { details, doc, options, reason, withEdition } from "./sunrise.fixture.js";

describe("normalizeResult: what is rejected", () => {
  it("rejects instead of guessing what the edition doesn't state", () => {
    expect(reason(doc, { ...details, physical_format: undefined })).toBe("format not stated");
    expect(reason(doc, { ...details, physical_format: "eBook epub" })).toBe(
      "not a print edition (eBook epub)",
    );
    expect(reason(doc, { ...details, number_of_pages: undefined })).toBe("page count not stated");
    expect(reason(doc, { ...details, publishers: [] })).toBeNull(); // the search index names it
    expect(reason(withEdition({ publisher: [] }), { ...details, publishers: [] })).toBe(
      "no publisher",
    );
    expect(reason(doc, undefined)).toBe("edition record unavailable");
  });

  it("rejects an edition in another language than the shelf's", () => {
    expect(reason(doc, { ...details, languages: [{ key: "/languages/eng" }] })).toBe(
      "edition is in en, not de",
    );
    expect(
      reason(doc, {
        ...details,
        languages: [{ key: "/languages/ger" }, { key: "/languages/ita" }],
      }),
    ).toBe("not an English or German edition");
  });

  it("passes over a cover taken out after review for another of the edition's own", () => {
    const flagged = normalizeResult(
      withEdition({ cover_i: 15288049 }),
      {
        ...details,
        covers: [15288049, 42],
      },
      options,
    );
    expect(flagged.ok && flagged.book.coverId).toBe(42);
    // No other cover: the record's is kept (never shown, coverImageUrl) and the book stays.
    const only = normalizeResult(
      withEdition({ cover_i: 15288049 }),
      {
        ...details,
        covers: [15288049],
      },
      options,
    );
    expect(only.ok && only.book.coverId).toBe(15288049);
  });

  it("rejects study guides, vocabulary editions and box sets", () => {
    expect(reason(doc, { ...details, title: "Summary of Sunrise on the Reaping" })).toBe(
      "summary only",
    );
    expect(reason(doc, { ...details, publishers: ["ICON Classics"] })).toBe(
      "study-edition imprint",
    );
    expect(reason(doc, { ...details, title: "Die Tribute von Panem 1-4 Box Set" })).toBe("box set");
  });

  it("requires a valid ISBN-13 and an author", () => {
    expect(reason(withEdition({ isbn: ["9783751207165"] }), details)).toBe("no ISBN-13");
    expect(reason({ ...doc, author_name: [] }, details)).toBe("no author");
  });
});
