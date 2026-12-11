import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "../storage-keys";
import { clearRecentlyViewed } from "./clear-recently-viewed";
import { isRememberingViews } from "./is-remembering-views";
import { readRecentlyViewed } from "./read-recently-viewed";
import { rememberViewed } from "./remember-viewed";
import { setRememberingViews } from "./set-remembering-views";

const memory = (entries: Record<string, string> = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};
const on = (list?: string) =>
  memory({
    [STORAGE_KEYS.rememberViewed]: "on",
    ...(list === undefined ? {} : { [STORAGE_KEYS.recentlyViewed]: list }),
  });

describe("recently viewed", () => {
  it("keeps nothing until switched on", () => {
    const s = memory();
    expect(isRememberingViews(s)).toBe(false);
    expect(rememberViewed("a", s)).toEqual([]);
    expect(s.map.size).toBe(0);
    // A list left behind without the switch is ignored.
    expect(readRecentlyViewed(memory({ [STORAGE_KEYS.recentlyViewed]: '["a"]' }))).toEqual([]);
  });

  it("switching off forgets the list", () => {
    const s = memory();
    setRememberingViews(true, s);
    rememberViewed("a", s);
    expect(readRecentlyViewed(s)).toEqual(["a"]);
    setRememberingViews(false, s);
    expect(s.map.size).toBe(0);
  });

  it("clear forgets the books, not the switch", () => {
    const s = on('["a"]');
    clearRecentlyViewed(s);
    expect(isRememberingViews(s)).toBe(true);
    expect(readRecentlyViewed(s)).toEqual([]);
  });

  it("puts the newest first, without duplicates, capped", () => {
    const s = on();
    rememberViewed("a", s);
    rememberViewed("b", s);
    expect(rememberViewed("a", s)).toEqual(["a", "b"]);
    for (let i = 0; i < RECENTLY_VIEWED_MAX + 3; i++) rememberViewed(`x${i}`, s);
    const list = readRecentlyViewed(s);
    expect(list).toHaveLength(RECENTLY_VIEWED_MAX);
    expect(list[0]).toBe(`x${RECENTLY_VIEWED_MAX + 2}`);
  });

  it("treats garbage, other shapes and missing storage as empty", () => {
    expect(readRecentlyViewed(on("{not json"))).toEqual([]);
    expect(readRecentlyViewed(on('{"a":1}'))).toEqual([]);
    expect(readRecentlyViewed(on('["a", 2, null, "b"]'))).toEqual(["a", "b"]);
    expect(readRecentlyViewed(undefined)).toEqual([]);
  });

  it("survives storage that throws on write", () => {
    const s = {
      getItem: (k: string) => (k === STORAGE_KEYS.rememberViewed ? "on" : null),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(rememberViewed("a", s)).toEqual(["a"]);
    expect(() => setRememberingViews(false, s)).not.toThrow();
  });
});
