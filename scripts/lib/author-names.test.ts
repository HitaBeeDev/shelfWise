import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasNonLatinLetters, latinName } from "./author-names.ts";

// Shaped like Open Library's real author records (fetched 2026-11-03).
const records = {
  murakami: {
    personal_name: "Murakami, Haruki",
    alternate_names: ["春樹 村上", "HARUKI MURAKAMI", "Murakami Haruki"],
  },
  solzhenitsyn: {
    personal_name: "Aleksandr Isaevich Solzhenit͡s︡yn",
    alternate_names: ["Алекса́ндр Иса́евич Солжени́цын", "Alexander Isayevich SOLZHENITSYN"],
  },
  zamyatin: {
    personal_name: "Evgeniĭ Ivanovich Zami͡atin",
    alternate_names: ["Yevgeny Ivanovich Zamyatin", "Evgenii Ivanovich Zamiatin"],
  },
  kawaguchi: { personal_name: "Toshikazu Kawaguchi", alternate_names: ["川口, 俊和"] },
};

describe("latinName", () => {
  it("leaves Latin names alone, accents included", () => {
    assert.equal(latinName("Emily Brontë"), "Emily Brontë");
    assert.equal(latinName("Patrick Süskind"), "Patrick Süskind");
  });

  it("flips 'Last, First' from the record (村上春樹 → Haruki Murakami)", () => {
    assert.equal(latinName("村上春樹", records.murakami), "Haruki Murakami");
  });

  it("skips spellings with transliteration marks and fixes ALL CAPS", () => {
    assert.equal(
      latinName("Александр Солженицын", records.solzhenitsyn),
      "Alexander Isayevich Solzhenitsyn",
    );
    assert.equal(
      latinName("Евгений Иванович Замятин", records.zamyatin),
      "Yevgeny Ivanovich Zamyatin",
    );
  });

  it("uses the record's personal name", () => {
    assert.equal(latinName("川口俊和", records.kawaguchi), "Toshikazu Kawaguchi");
  });

  it("uses a Latin name already in brackets", () => {
    assert.equal(latinName("孙武 (Sun Tzu)"), "Sun Tzu");
  });

  it("returns null when there is no Latin spelling", () => {
    assert.equal(latinName("村上春樹"), null);
    assert.equal(latinName("村上春樹", { alternate_names: ["春樹 村上"] }), null);
  });

  it("detects non-Latin letters", () => {
    assert.equal(hasNonLatinLetters("村上春樹"), true);
    assert.equal(hasNonLatinLetters("Yaʻel Akhmon"), false);
  });
});
