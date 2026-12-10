import { describe, expect, it } from "vitest";

import { mergeImport, outsideKey } from "./bookshelf-rules.js";

describe("mergeImport", () => {
  const current = {
    status: "READING" as const,
    owned: false,
    startedOn: null,
    finishedOn: null,
    rating: 4,
    notes: null,
    tags: ["fav"],
  };

  it("fills only what's empty, adds tags, turns owned on, never overwrites", () => {
    expect(
      mergeImport(current, {
        status: "READ",
        owned: true,
        startedOn: "2024-01-01",
        finishedOn: "2024-02-01",
        rating: 2,
        notes: "From Goodreads",
        tags: ["fav", "classics"],
      }),
    ).toEqual({
      owned: true,
      startedOn: "2024-01-01",
      finishedOn: "2024-02-01",
      notes: "From Goodreads",
      tags: ["fav", "classics"],
    });
  });

  it("dates come as a pair only when both are empty; nothing new is no change", () => {
    const dated = { ...current, startedOn: "2025-05-01" };
    expect(mergeImport(dated, { ...dated, finishedOn: "2024-01-01", startedOn: null })).toEqual({});
  });

  it("caps tags at the per-book limit", () => {
    const many = Array.from({ length: 12 }, (_, i) => `t${i}`);
    expect(mergeImport(current, { ...current, tags: many }).tags).toHaveLength(10);
  });
});

it("outsideKey ignores case and spacing", () => {
  expect(outsideKey(" The  Road ", "Cormac McCarthy")).toBe(
    outsideKey("the road", "cormac mccarthy"),
  );
});
