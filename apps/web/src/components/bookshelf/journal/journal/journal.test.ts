import type { ShelfEntry } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { challenge } from "./challenge";
import { compositionOf } from "./composition-of";
import { orderFor } from "./order-for";

const entry = (id: string, extra: Partial<ShelfEntry>) =>
  ({
    id,
    addedAt: "2026-01-01T00:00:00Z",
    startedOn: null,
    finishedOn: null,
    ...extra,
  }) as ShelfEntry;
const ids = (list: ShelfEntry[]) => list.map((e) => e.id);

describe("challenge", () => {
  it("counts real progress, one segment per book for small goals", () => {
    expect(challenge(4, 12)).toMatchObject({
      percent: 33,
      remaining: 8,
      beyond: 0,
      segments: 12,
      filled: 4,
    });
  });

  it("goes past 100% and keeps the bar full when the goal is passed", () => {
    expect(challenge(15, 12)).toMatchObject({ percent: 125, remaining: 0, beyond: 3, filled: 12 });
  });

  it("uses fewer, larger segments for large goals", () => {
    expect(challenge(50, 100)).toMatchObject({ segments: 20, filled: 10, percent: 50 });
    expect(challenge(0, 24).segments).toBe(24);
    expect(challenge(0, 25).segments).toBe(20);
  });

  it("only fills a segment once it is fully earned", () => {
    expect(challenge(9, 100).filled).toBe(1);
    expect(challenge(4, 100).filled).toBe(0);
  });
});

describe("orderFor", () => {
  it("reads Read by finish date, newest first, undated last", () => {
    const list = [
      entry("a", { finishedOn: "2026-02-01" }),
      entry("b", {}),
      entry("c", { finishedOn: "2026-06-01" }),
    ];
    expect(ids(orderFor(list, "READ"))).toEqual(["c", "a", "b"]);
  });

  it("reads Reading by start date and Want to read by when it was added", () => {
    const list = [
      entry("a", { startedOn: "2026-01-02", addedAt: "2026-03-01T00:00:00Z" }),
      entry("b", { startedOn: "2026-05-02", addedAt: "2026-01-01T00:00:00Z" }),
    ];
    expect(ids(orderFor(list, "READING"))).toEqual(["b", "a"]);
    expect(ids(orderFor(list, "WANT_TO_READ"))).toEqual(["a", "b"]);
  });
});

describe("compositionOf", () => {
  it("features books being read up to four, else follows the count", () => {
    expect(compositionOf("READING", 4)).toBe("feature");
    expect(compositionOf("READING", 5)).toBe("compact");
    expect(compositionOf("READ", 2)).toBe("feature");
    expect(compositionOf("READ", 3)).toBe("gallery");
    expect(compositionOf("ALL", 9)).toBe("compact");
  });
});
