import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  looksLikeSpamTitle,
  workTitleOf,
  dedupeEditions,
  type EditionInput,
  normalizeEdition,
  readOnlineOf,
} from "./normalize-edition.ts";

const description =
  "Die junge Celaena Sardothien, berüchtigtste Assassinin des Königreichs, lässt sich nicht gern Vorschriften machen.";

/** Shaped like the real cached record for ISBN 9783423717588. */
const input: EditionInput = {
  isbn: "9783423717588",
  details: {
    title: "Throne of Glass",
    subtitle: "Celaenas Geschichte",
    authors: [{ key: "/authors/OL7115219A", name: "Sarah J. Maas" }],
    key: "/books/OL39641255M",
    isbn_13: ["9783423717588"],
    isbn_10: ["3423717580"],
    number_of_pages: 476,
    physical_format: "Paperback",
    languages: [{ key: "/languages/ger" }],
    publishers: ["dtv"],
    publish_date: "December 8, 2017",
    subjects: ["Fantasy"],
    description: { type: "/type/text", value: description },
    covers: [15219481],
    works: [{ key: "/works/OL17546674W" }],
  },
  work: { title: "The Assassin’s Blade" },
  hit: {
    genre: "fantasy",
    work: {
      title: "The Assassin’s Blade",
      author_name: ["Sarah J. Maas"],
      author_key: ["OL7115219A"],
      first_publish_year: 2014,
      subject: ["Fiction", "Female assassins in fiction", "[series:Throne_of_Glass]", "Assassins"],
    },
    edition: { publisher: ["dtv"], publish_year: [2017], cover_i: 15219481 },
  },
};

const reasonsFor = (overrides: Partial<EditionInput>) => {
  const result = normalizeEdition({ ...input, ...overrides });
  return "rejected" in result ? result.rejected.reasons : [];
};

describe("normalizeEdition", () => {
  it("maps a complete edition to a valid BookSeed", () => {
    const result = normalizeEdition(input);
    assert.ok("book" in result, JSON.stringify(result));
    const { book } = result;
    assert.equal(book.language, "de");
    assert.equal(book.format, "PAPERBACK");
    assert.equal(book.pages, 476);
    assert.equal(book.publishedYear, 2017);
    assert.equal(book.genre, "fantasy");
    assert.equal(book.coverId, 15219481);
    assert.deepEqual(book.work, {
      title: "The Assassin’s Blade",
      openLibraryKey: "OL17546674W",
      firstPublishedYear: 2014,
      awards: [], // added later from Wikidata (withAwards)
    });
    assert.deepEqual(book.authors, [
      // photo: added later from Commons (withAuthorPhotos)
      { name: "Sarah J. Maas", openLibraryKey: "OL7115219A", role: "AUTHOR", photo: null },
    ]);
    assert.deepEqual(book.tags, ["fantasy", "female assassins in fiction", "assassins"]);
    assert.equal(book.descriptionSource, "OPEN_LIBRARY");
    assert.ok(book.priceCents >= 800 && book.priceCents <= 1500);
  });

  it("falls back to the work's authors when the edition has none", () => {
    const result = normalizeEdition({ ...input, details: { ...input.details, authors: [] } });
    assert.ok("book" in result);
    assert.equal(result.book.authors[0]?.name, "Sarah J. Maas");
  });

  it("takes only the work's first author: the rest are other editions' translators", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, authors: [] },
      hit: {
        ...input.hit!,
        work: {
          ...input.hit!.work,
          author_name: ["Cheryl Strayed", "Isabel Ferrer", "Carlos Milla"],
          author_key: ["OL1426174A", "OL7330949A", "OL7340123A"],
        },
      },
    });
    assert.ok("book" in result);
    assert.deepEqual(
      result.book.authors.map((a) => a.name),
      ["Cheryl Strayed"],
    );
  });

  it("drops placeholder authors and uses the work's instead", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, authors: [{ name: "n/a" }, { name: "TBD" }] },
    });
    assert.ok("book" in result);
    assert.deepEqual(
      result.book.authors.map((a) => a.name),
      ["Sarah J. Maas"],
    );
  });

  it("trusts the work's authors when the edition credits someone else entirely", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, authors: [{ key: "/authors/OL1A", name: "B.A. Paris" }] },
    });
    assert.ok("book" in result);
    assert.deepEqual(
      result.book.authors.map((a) => a.name),
      ["Sarah J. Maas"],
    );
  });

  it("keeps the edition's list when it overlaps the work's (adds an illustrator, say)", () => {
    const result = normalizeEdition({
      ...input,
      details: {
        ...input.details,
        authors: [
          { key: "/authors/OL2A", name: "David Spence" },
          { key: "/authors/OL7115219A", name: "Sarah J. Maas" },
        ],
      },
    });
    assert.ok("book" in result);
    assert.deepEqual(
      result.book.authors.map((a) => a.name),
      ["David Spence", "Sarah J. Maas"],
    );
  });

  it("lists every reason, not just the first", () => {
    const reasons = reasonsFor({
      details: {
        ...input.details,
        physical_format: "ebook",
        number_of_pages: undefined,
        description: "",
      },
      work: null,
    });
    assert.deepEqual(reasons, [
      "no paperback/hardcover format (ebook)",
      "no page count",
      "no description",
    ]);
  });

  it("rejects spam titles outright", () => {
    assert.deepEqual(
      reasonsFor({
        details: { ...input.details, title: "((ALL (FAQ’s Guide))) Does Expedia Work 24/7?" },
      }),
      ["spam title"],
    );
  });

  it("rejects editions in other languages and ones no catalog subject found", () => {
    assert.ok(
      reasonsFor({
        details: { ...input.details, languages: [{ key: "/languages/fre" }] },
      }).includes("not an English or German edition (fre)"),
    );
    assert.ok(reasonsFor({ hit: null }).includes("no genre (not found by a catalog subject)"));
  });

  it("reports schema failures with their field", () => {
    const reasons = reasonsFor({ details: { ...input.details, number_of_pages: 9000 } });
    assert.equal(reasons.length, 1);
    assert.match(reasons[0]!, /^pages: /);
  });

  it("rejects an edition Open Library didn't return", () => {
    assert.deepEqual(reasonsFor({ details: null }), ["not found in Open Library"]);
  });
});

describe("language, format and pages", () => {
  it("rejects a record that mixes in another language", () => {
    const reasons = reasonsFor({
      details: {
        ...input.details,
        languages: [{ key: "/languages/est" }, { key: "/languages/eng" }],
      },
    });
    assert.deepEqual(reasons, ["not an English or German edition (est, eng)"]);
  });

  it("takes the language from the search index when the record lists none", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, languages: [] },
      hit: { ...input.hit!, edition: { ...input.hit!.edition, language: ["ger"] } },
    });
    assert.ok("book" in result);
    assert.equal(result.book.language, "de");
  });

  it("reads the page count from the pagination text", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, number_of_pages: undefined, pagination: "xvii, 312 p." },
    });
    assert.ok("book" in result);
    assert.equal(result.book.pages, 312);
  });
});

describe("ISBN checks", () => {
  it("rejects a record that doesn't carry the ISBN we asked for", () => {
    const reasons = reasonsFor({
      isbn: "9780765377067",
      details: {
        ...input.details,
        title: "Kolme keha probleem",
        isbn_13: ["9789949683659"],
        // The English edition's ISBN-10, listed on the Estonian record by mistake.
        isbn_10: ["0765377063"],
      },
    });
    assert.deepEqual(reasons, ["Open Library returned another edition (9789949683659)"]);
  });

  it("accepts a record that only lists the ISBN-10 form", () => {
    const result = normalizeEdition({
      ...input,
      details: { ...input.details, isbn_13: [], isbn_10: ["3-423-71758-0"] },
    });
    assert.ok("book" in result);
  });

  it("dedupes by ISBN and by edition record, keeping the lowest ISBN", () => {
    const record = (key: string) => ({ key, title: "Same" });
    const { kept, duplicates } = dedupeEditions([
      { isbn: "9783423717588", details: record("/books/OL1M") },
      { isbn: "9780099448822", details: record("/books/OL1M") },
      { isbn: "9780099448822", details: record("/books/OL1M") },
      { isbn: "9781408855676", details: record("/books/OL2M") },
      { isbn: "9780439023498", details: null },
    ]);
    assert.deepEqual(
      kept.map((e) => e.isbn),
      ["9780099448822", "9780439023498", "9781408855676"],
    );
    assert.deepEqual(
      duplicates.map((d) => d.reasons[0]),
      ["duplicate edition of 9780099448822", "duplicate edition of 9780099448822"],
    );
  });
});

describe("readOnlineOf", () => {
  it("keeps free reading (full) and free loans (borrow) on the Internet Archive", () => {
    assert.deepEqual(
      readOnlineOf({
        preview: "full",
        preview_url: "https://archive.org/details/awakening0000chop_v1b6",
      }),
      { access: "full", url: "https://archive.org/details/awakening0000chop_v1b6" },
    );
    assert.deepEqual(
      readOnlineOf({
        preview: "borrow",
        preview_url: "http://archive.org/details/redqueen0000vict?ref=ol",
      }),
      { access: "borrow", url: "https://archive.org/details/redqueen0000vict" },
    );
  });

  it("drops what a shopper can't open, and links to anywhere else", () => {
    assert.equal(
      readOnlineOf({ preview: "restricted", preview_url: "https://archive.org/details/x" }),
      null,
    );
    assert.equal(
      readOnlineOf({ preview: "noview", preview_url: "http://openlibrary.org/books/OL1M" }),
      null,
    );
    assert.equal(
      readOnlineOf({ preview: "full", preview_url: "https://evil.example/details/x" }),
      null,
    );
    assert.equal(readOnlineOf({ preview: "borrow", preview_url: "not a url" }), null);
    assert.equal(readOnlineOf(null), null);
  });
});

describe("workTitleOf", () => {
  const spam =
    "Classic List of Expedia.™ Customer Service Phone Numbers in the USA – Full Detailed Guide";

  it("skips a vandalised work title for the next one, then the edition's", () => {
    assert.ok(looksLikeSpamTitle(spam));
    assert.equal(workTitleOf([spam, "Fahrenheit 451"], "Fahrenheit 451 (de)"), "Fahrenheit 451");
    assert.equal(workTitleOf([spam, undefined], "Fahrenheit 451"), "Fahrenheit 451");
  });

  it("keeps a real work title, original script included", () => {
    assert.equal(workTitleOf(["  海辺のカフカ "], "Kafka am Strand"), "海辺のカフカ");
    assert.equal(workTitleOf([undefined, ""], "Emma"), "Emma");
  });
});
