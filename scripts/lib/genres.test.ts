import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { assignGenre } from "./genres.ts";

describe("assignGenre", () => {
  it("files The Martian under science fiction even when a thriller search found it", () => {
    const subjects = [
      "Science-fiction",
      "Science Fiction & Fantasy",
      "Suspense & Thriller",
      "Science fiction",
      "Astronauts",
      "Mars (Planet)",
    ];
    assert.equal(assignGenre(subjects, { prior: "thriller" }), "science-fiction");
  });

  it("reads German subjects", () => {
    assert.equal(assignGenre(["Krimi", "Kriminalroman", "Mord"], { prior: "literary" }), "mystery");
    assert.equal(assignGenre(["Liebesroman", "Liebe"], { prior: "literary" }), "romance");
  });

  it("does not count fiction subjects toward nonfiction genres", () => {
    const subjects = [
      "World War, 1939-1945, fiction",
      "Historical fiction",
      "Fiction, historical, general",
    ];
    assert.equal(assignGenre(subjects, { prior: "history" }), "historical");
  });

  it("files memoirs and biographies under biography", () => {
    assert.equal(
      assignGenre(["Biography & Autobiography", "Comedians", "Apartheid"], { prior: "history" }),
      "biography",
    );
  });

  it("keeps a novel out of nonfiction genres even with nonfiction-looking subjects", () => {
    // The real record's shape: 7 fiction subjects, 2 psychology ones.
    const subjects = [
      "Fiction",
      "Japan, fiction",
      "Magic realism (Literature)",
      "Detective and mystery stories",
      "Self-actualization (Psychology)",
      "Self-actulaization (Psychology)",
    ];
    assert.notEqual(assignGenre(subjects, { prior: "mystery" }), "science");
  });

  it("does not mistake nonfiction markers for fiction (A Brief History of Time)", () => {
    const subjects = [
      "Nonfiction",
      "nyt:audio-nonfiction=2018-04-08",
      "Cosmology",
      "Physics",
      "Astronomy",
      "Science, history",
    ];
    assert.equal(assignGenre(subjects, { prior: "history" }), "science");
  });

  it("makes old fiction a classic", () => {
    const subjects = ["Love stories", "Courtship", "England, fiction", "Fiction"];
    assert.equal(assignGenre(subjects, { prior: "romance", firstPublishedYear: 1813 }), "classics");
    assert.equal(assignGenre(subjects, { prior: "romance", firstPublishedYear: 2005 }), "romance");
  });

  it("does not make old nonfiction a classic", () => {
    assert.equal(
      assignGenre(["Military art and science", "Early works to 1800"], {
        prior: "history",
        firstPublishedYear: 1645,
      }),
      "history",
    );
  });

  it("ignores shelf-list subjects and doesn't read 'science fiction' as science", () => {
    assert.equal(
      assignGenre(
        ["Long now manual for civilization", "Fiction, historical", "Historical fiction"],
        {
          prior: "history",
        },
      ),
      "historical",
    );
    assert.notEqual(
      assignGenre(["Science fiction, fantasy, horror"], { prior: "fantasy" }),
      "science",
    );
  });

  it("falls back to the catalog subject's genre when nothing matches", () => {
    assert.equal(assignGenre(["Families", "Friendship"], { prior: "literary" }), "literary");
    assert.equal(assignGenre([], { prior: "fantasy" }), "fantasy");
  });
});
