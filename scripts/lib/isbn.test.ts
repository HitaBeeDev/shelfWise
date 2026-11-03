import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cleanIsbn, isbn10To13, isValidIsbn10, isValidIsbn13, pickIsbn13 } from "./isbn.ts";

describe("isbn", () => {
  it("cleans hyphens, spaces and a lowercase x", () => {
    assert.equal(cleanIsbn("3-423-71758-0"), "3423717580");
    assert.equal(cleanIsbn(" 0-8044-2957-x "), "080442957X");
  });

  it("validates check digits", () => {
    assert.equal(isValidIsbn13("9783423717588"), true);
    assert.equal(isValidIsbn13("9783423717589"), false);
    assert.equal(isValidIsbn13("1234567890123"), false);
    assert.equal(isValidIsbn10("3423717580"), true);
    assert.equal(isValidIsbn10("080442957X"), true);
    assert.equal(isValidIsbn10("3423717581"), false);
  });

  it("converts ISBN-10 to ISBN-13", () => {
    assert.equal(isbn10To13("3423717580"), "9783423717588");
    assert.equal(isbn10To13("0099448823"), "9780099448822");
    assert.equal(isValidIsbn13(isbn10To13("080442957X")), true);
  });

  it("prefers a valid ISBN-13, then converts a valid ISBN-10", () => {
    assert.equal(pickIsbn13(["3423717580", "9783423717588"]), "9783423717588");
    assert.equal(pickIsbn13(["0-09-944882-3"]), "9780099448822");
    assert.equal(pickIsbn13(["9783423717589", "3423717580"]), "9783423717588");
    assert.equal(pickIsbn13(["junk", "123"]), null);
    assert.equal(pickIsbn13(), null);
  });
});
