import { describe, expect, it } from "vitest";

import { applyStatus, mergeImport, outsideKey, progressProblem } from "./bookshelf-rules.js";

const blank = { status: null, startedOn: null, finishedOn: null, currentPage: null };
const TODAY = "2026-11-23";

describe("applyStatus", () => {
  it("Reading starts today, Read finishes today on the last page", () => {
    const reading = applyStatus(blank, { status: "READING" }, TODAY, 300);
    expect(reading).toEqual({
      status: "READING",
      startedOn: TODAY,
      finishedOn: null,
      currentPage: null,
    });
    expect(applyStatus(reading, { status: "READ" }, "2026-11-30", 300)).toEqual({
      status: "READ",
      startedOn: TODAY,
      finishedOn: "2026-11-30",
      currentPage: 300,
    });
  });

  it("keeps dates given in the same change, and pages unknown stay unknown", () => {
    expect(applyStatus(blank, { status: "READ", finishedOn: "2025-01-02" }, TODAY, null)).toEqual({
      status: "READ",
      startedOn: null,
      finishedOn: "2025-01-02",
      currentPage: null,
    });
  });

  it("reading a finished book again starts over", () => {
    const read = {
      status: "READ" as const,
      startedOn: "2025-01-01",
      finishedOn: "2025-02-01",
      currentPage: 300,
    };
    expect(applyStatus(read, { status: "READING" }, TODAY, 300)).toEqual({
      status: "READING",
      startedOn: TODAY,
      finishedOn: null,
      currentPage: 0,
    });
  });

  it("Want to read and no status keep the history; no status change touches nothing else", () => {
    const read = {
      status: "READ" as const,
      startedOn: "2025-01-01",
      finishedOn: "2025-02-01",
      currentPage: 300,
    };
    expect(applyStatus(read, { status: "WANT_TO_READ" }, TODAY, 300)).toEqual({
      ...read,
      status: "WANT_TO_READ",
    });
    expect(applyStatus(read, { currentPage: 12 }, TODAY, 300)).toEqual({
      ...read,
      currentPage: 12,
    });
  });
});

describe("progressProblem", () => {
  it("dates in order, not in the future, page within the book", () => {
    const ok = {
      status: "READING" as const,
      startedOn: "2026-01-01",
      finishedOn: null,
      currentPage: 10,
    };
    expect(progressProblem(ok, 100, TODAY)).toBeNull();
    expect(progressProblem({ ...ok, finishedOn: "2025-12-31" }, 100, TODAY)).toMatch(/before/);
    expect(progressProblem({ ...ok, startedOn: "2026-11-24" }, 100, TODAY)).toMatch(/future/);
    expect(progressProblem({ ...ok, currentPage: 101 }, 100, TODAY)).toMatch(/100 pages/);
    expect(progressProblem({ ...ok, currentPage: 5000 }, null, TODAY)).toBeNull();
  });
});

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
