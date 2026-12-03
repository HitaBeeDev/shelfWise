import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isBoxSet,
  notTheBookReason,
  priceFor,
  stockFor,
  toFormat,
  toLanguage,
  toPages,
  toTags,
  toYear,
} from "./catalog-rules.ts";

describe("toFormat", () => {
  it("maps English and German paperback / hardcover names", () => {
    for (const name of [
      "Paperback",
      "Mass Market Paperback",
      "Taschenbuch",
      "Softcover",
      "paper back",
      "Papperback",
      "Pocket Book",
    ]) {
      assert.equal(toFormat(name), "PAPERBACK", name);
    }
    for (const name of [
      "Hardcover",
      "Gebundene Ausgabe",
      "Library Binding",
      "hardback",
      "Turtleback",
    ]) {
      assert.equal(toFormat(name), "HARDCOVER", name);
    }
  });

  it("rejects everything else", () => {
    for (const name of [
      "ebook",
      "MP3 CD",
      "Board book",
      "paperback; hardcover",
      "",
      null,
      undefined,
    ]) {
      assert.equal(toFormat(name), null, String(name));
    }
  });
});

describe("toLanguage", () => {
  it("accepts English, German, or both (first listed wins)", () => {
    assert.equal(toLanguage(["/languages/ger"]), "de");
    assert.equal(toLanguage(["/languages/eng"]), "en");
    assert.equal(toLanguage(["/languages/eng", "/languages/ger"]), "en");
    assert.equal(toLanguage(["ger", "eng"]), "de");
  });

  it("rejects any other language, also mixed with English or German", () => {
    assert.equal(toLanguage(["/languages/fre"]), null);
    assert.equal(toLanguage(["/languages/est", "/languages/eng"]), null);
    assert.equal(toLanguage(["/languages/ger", "/languages/lat"]), null);
    assert.equal(toLanguage([]), null);
  });
});

describe("toPages", () => {
  it("uses number_of_pages, else the pagination text", () => {
    assert.equal(toPages(476, "xii, 900 p."), 476);
    assert.equal(toPages(undefined, "290 pages"), 290);
    assert.equal(toPages(undefined, "xvii, 312 p."), 312);
    assert.equal(toPages(0, "171p"), 171);
  });

  it("returns null when there is no number", () => {
    assert.equal(toPages(undefined, "p. cm."), null);
    assert.equal(toPages(undefined, undefined), null);
  });
});

describe("toYear", () => {
  it("finds a four-digit year", () => {
    assert.equal(toYear("December 8, 2017"), 2017);
    assert.equal(toYear("März 2015"), 2015);
    assert.equal(toYear("199x"), null);
    assert.equal(toYear(undefined), null);
  });
});

describe("toTags", () => {
  it("cleans, drops generic and machine tags, dedupes", () => {
    assert.deepEqual(
      toTags([
        "Fiction",
        "Emotions, fiction",
        "[series:Throne_of_Glass]",
        "nyt:combined=2014",
        "Emotions",
        "Survival",
        "General",
      ]),
      ["emotions", "survival"],
    );
  });

  it("splits BISAC subjects into their parts", () => {
    assert.deepEqual(
      toTags([
        "Fiction, thrillers, psychological",
        "Fiction / Literary",
        "Fiction, mystery & detective, general",
      ]),
      ["thrillers", "psychological", "literary", "mystery & detective"],
    );
  });

  it("drops reading levels, lists, asides and non-English/German subjects", () => {
    assert.deepEqual(
      toTags([
        "Reading Level-Grade 12",
        "New York Times bestseller",
        "open_syllabus_project",
        "British and Irish fiction (fictional works by one author)",
        "Ficción",
        "Romans, nouvelles",
        "Biografía",
        "Amerikanisches Englisch",
        "Frauen",
        "Weltkrieg",
        "Mädchen",
      ]),
      ["frauen", "weltkrieg", "mädchen"],
    );
  });

  it("drops library subdivisions and graded-reader labels (the seed's 1984)", () => {
    assert.deepEqual(
      toTags([
        "Totalitarianism -- Fiction.",
        "Totalitarianism",
        "Totalitarianism -- Fiction",
        "Dystopias",
        "Textbooks for foreign speakers",
        "Lectures et morceaux choisis",
        "Readers for new literates",
        "High interest-low vocabulary books",
        "London (England) -- Fiction",
        "Science fiction",
      ]),
      ["totalitarianism", "dystopias", "london", "science fiction"],
    );
  });

  it("drops Spanish and French without accents, broken text and other alphabets", () => {
    assert.deepEqual(
      toTags([
        "Totalitarismo",
        "Terrorismo estatal",
        "Censura",
        "Juegos del hambre",
        "Pouvoir",
        "Guerre mondiale, 1939-1945",
        "Roman policier",
        "contrãole (psychologie",
        "Ravensbruc\u0308k",
        "Franc-mac\u02b9onnerie",
        "Ameriška književnost",
        "Love—Fiction",
        "Violencia en la familia",
        "Cours et courtisans",
        "Roman fantastique",
        "Prisoners of war",
        "Las Vegas",
        "Los Angeles",
        "Roman mythology",
        "Salem’s Lot",
        "Märchen",
      ]),
      [
        "love",
        "prisoners of war",
        "las vegas",
        "los angeles",
        "roman mythology",
        "salem’s lot",
        "märchen",
      ],
    );
  });

  it("stops at the maximum", () => {
    assert.equal(toTags(["a1", "b2", "c3", "d4"], 2).length, 2);
  });
});

describe("priceFor", () => {
  it("is fixed per ISBN and inside the format's range, ending .00 or .99", () => {
    for (const isbn of ["9783423717588", "9780099448822", "9780439023498", "9781408855676"]) {
      const pb = priceFor(isbn, "PAPERBACK");
      const hc = priceFor(isbn, "HARDCOVER");
      assert.equal(priceFor(isbn, "PAPERBACK"), pb);
      assert.ok(pb >= 800 && pb <= 1500, `${pb}`);
      assert.ok(hc >= 1800 && hc <= 3000, `${hc}`);
      for (const cents of [pb, hc]) assert.ok([0, 99].includes(cents % 100), `${cents}`);
    }
  });

  it("never goes past the top of the range (no €15.99 paperback)", () => {
    const prices = new Set(
      Array.from({ length: 2000 }, (_, i) => priceFor(String(9780000000000 + i), "PAPERBACK")),
    );
    assert.equal(Math.max(...prices), 1500);
    assert.equal(Math.min(...prices), 800);
  });
});

describe("stockFor", () => {
  it("is 0–40, fixed per ISBN, with some editions out of stock", () => {
    const stocks = Array.from({ length: 2000 }, (_, i) => stockFor(String(9780000000000 + i)));
    assert.ok(stocks.every((s) => s >= 0 && s <= 40));
    assert.ok(stocks.filter((s) => s === 0).length > 50);
    assert.equal(stockFor("9783423717588"), stockFor("9783423717588"));
  });
});

describe("notTheBookReason", () => {
  it("rejects study, summary, thesaurus and abridged editions", () => {
    assert.equal(
      notTheBookReason({
        title: "Wuthering Heights",
        subtitle:
          "Webster's German Thesaurus Edition for ESL, EFL, TOEFL, TOEIC, and AP Test Preparation",
        publisher: "ICON Classics",
      }),
      "thesaurus edition",
    );
    assert.equal(notTheBookReason({ title: "Summary of Atomic Habits" }), "summary only");
    assert.equal(
      notTheBookReason({ title: "The Great Gatsby", subtitle: "SparkNotes Literature Guide" }),
      "study guide",
    );
    assert.equal(
      notTheBookReason({ title: "Lektüreschlüssel zu Johann Wolfgang Goethe: Faust I" }),
      "study guide",
    );
    assert.equal(
      notTheBookReason({ title: "Workbook for The Body Keeps the Score" }),
      "workbook for another book",
    );
    assert.equal(
      notTheBookReason({ title: "Pride and Prejudice", editionName: "Abridged edition" }),
      "abridged or graded edition",
    );
    assert.equal(
      notTheBookReason({ title: "Jane Eyre", publisher: "Webster's Thesaurus Editions" }),
      "study-edition imprint",
    );
  });

  it("keeps real books that only share a word", () => {
    assert.equal(notTheBookReason({ title: "The Anxiety and Phobia Workbook" }), null);
    assert.equal(notTheBookReason({ title: "War and Peace", editionName: "Unabridged" }), null);
    assert.equal(notTheBookReason({ title: "Der Thesaurus", subtitle: "Roman" }), null);
    assert.equal(
      notTheBookReason({ title: "Wuthering Heights", publisher: "Penguin Classics" }),
      null,
    );
    assert.equal(notTheBookReason({ title: "The Summary", subtitle: "A Novel" }), null);
  });
});

describe("toFormat: German bindings spelled out", () => {
  it("reads them as paperbacks", () => {
    for (const raw of [
      "kartonierte Ausgabe",
      "Broschierte Ausgabe",
      "Klappenbroschur",
      "Taschenbuchausgabe",
    ]) {
      assert.equal(toFormat(raw), "PAPERBACK", raw);
    }
  });
});

describe("isBoxSet", () => {
  it("rejects bundles of several books", () => {
    for (const title of [
      "Sally Rooney 3 Books Collection Set",
      "The Hunger Games 4-Book Paperback Box Set",
      "Harry Potter Boxed Set",
      "A Court of Thorns and Roses Box Set",
      "Die Tribute von Panem 1–3: Sammelband",
      "Percy Jackson Bücherset",
    ]) {
      assert.equal(isBoxSet(title), true, title);
    }
  });
  it("keeps single books, even with set or collection in the title", () => {
    for (const title of [
      "Fourth Wing",
      "The Collected Stories",
      "Set in Stone",
      "The Book Collector",
      "Ein Buch für alle",
    ]) {
      assert.equal(isBoxSet(title), false, title);
    }
  });
});
