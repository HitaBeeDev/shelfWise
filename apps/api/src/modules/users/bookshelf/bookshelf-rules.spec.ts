import { describe, expect, it } from "vitest";

import { applyStatus, progressProblem } from "./bookshelf-rules.js";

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
