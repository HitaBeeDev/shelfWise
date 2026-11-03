import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { priceFor, stockFor, toFormat, toLanguage, toTags, toYear } from "./catalog-rules.ts";

describe("toFormat", () => {
  it("maps English and German paperback / hardcover names", () => {
    for (const name of [
      "Paperback",
      "Mass Market Paperback",
      "Taschenbuch",
      "Softcover",
      "paper back",
    ]) {
      assert.equal(toFormat(name), "PAPERBACK", name);
    }
    for (const name of ["Hardcover", "Gebundene Ausgabe", "Library Binding", "hardback"]) {
      assert.equal(toFormat(name), "HARDCOVER", name);
    }
  });

  it("rejects everything else", () => {
    for (const name of ["ebook", "MP3 CD", "Board book", "", null, undefined]) {
      assert.equal(toFormat(name), null, String(name));
    }
  });
});

describe("toLanguage", () => {
  it("takes the first English or German language", () => {
    assert.equal(toLanguage(["/languages/ger"]), "de");
    assert.equal(toLanguage(["/languages/spa", "/languages/eng"]), "en");
    assert.equal(toLanguage(["/languages/fre"]), null);
    assert.equal(toLanguage([]), null);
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
