import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  dimensionsOf,
  editionFeaturesOf,
  readingAgeMinOf,
  titleWithoutAge,
  weightGramsOf,
} from "./edition-details.ts";

describe("edition details", () => {
  it("names the features the edition states (real catalog records)", () => {
    assert.deepEqual(editionFeaturesOf(["Movie Tie-In Edition (3)", "American Psycho"]), [
      "movieTieIn",
    ]);
    assert.deepEqual(editionFeaturesOf(["Large Print edition", "Hardcover"]), ["largePrint"]);
    assert.deepEqual(editionFeaturesOf(["Illustrated ed., First Edition (1)"]), ["illustrated"]);
    assert.deepEqual(editionFeaturesOf(["Collector's Edition"]), ["collectors"]);
    assert.deepEqual(editionFeaturesOf(["Großdruck", "Signierte Ausgabe"]), [
      "largePrint",
      "signed",
    ]);
    assert.deepEqual(editionFeaturesOf(["1st ed.", "printing (62)", null, undefined]), []);
  });

  it("converts sizes to millimetres and drops what isn't a book's size", () => {
    assert.deepEqual(dimensionsOf("6.7 x 4.2 x 0.9 inches"), {
      heightMm: 170,
      widthMm: 107,
      depthMm: 23,
    });
    assert.deepEqual(dimensionsOf("17.75 x 10.5 x 1 centimeters"), {
      heightMm: 178,
      widthMm: 105,
      depthMm: 10,
    });
    assert.equal(dimensionsOf("24 x  x  centimeters"), null); // incomplete
    assert.equal(dimensionsOf("2 x 5 x 2 inches"), null); // 5 cm high, wider than tall
    assert.equal(dimensionsOf(undefined), null);
  });

  it("converts weights to grams within a book's range", () => {
    assert.equal(weightGramsOf("1.4 pounds"), 635);
    assert.equal(weightGramsOf("5 ounces"), 142);
    assert.equal(weightGramsOf("194 grams"), 194);
    assert.equal(weightGramsOf("40 pounds"), null);
    assert.equal(weightGramsOf("heavy"), null);
  });

  it("reads a written-out age, German or English, and nothing else", () => {
    assert.equal(readingAgeMinOf(["Hüter der Erinnerung. ( Ab 12 J.)."]), 12);
    assert.equal(readingAgeMinOf(["1. Auflage ; Graphic Novel ab 8 Jahren (GER)"]), 8);
    assert.equal(readingAgeMinOf(["for ages 9-12"]), 9);
    assert.equal(readingAgeMinOf(["Ages 14+"]), 14);
    assert.equal(readingAgeMinOf(["The Age of Surveillance Capitalism", "Ab 1945"]), null);
  });

  it("takes the age note and a stray full stop out of the title, never an ellipsis", () => {
    assert.equal(titleWithoutAge("Hüter der Erinnerung. ( Ab 12 J.)."), "Hüter der Erinnerung");
    assert.equal(titleWithoutAge("Der Kleine Hobbit"), "Der Kleine Hobbit");
    assert.equal(titleWithoutAge("Die Kunst des Krieges."), "Die Kunst des Krieges");
    assert.equal(titleWithoutAge("Wer die Nachtigall stört..."), "Wer die Nachtigall stört...");
  });
});
