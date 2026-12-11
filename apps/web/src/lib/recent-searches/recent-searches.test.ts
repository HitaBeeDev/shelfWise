import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "../storage-keys";
import { clearRecentSearches } from "./clear-recent-searches";
import { readRecentSearches } from "./read-recent-searches";
import { RECENT_SEARCHES_MAX } from "./recent-searches.constants";
import { rememberSearch } from "./remember-search";

const memory = (entries: Record<string, string> = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};

describe("recent searches", () => {
  it("puts the newest first and keeps one copy, ignoring case and extra spaces", () => {
    const s = memory();
    rememberSearch("krimi", s);
    rememberSearch("fantasy", s);
    expect(rememberSearch("  Krimi   ", s)).toEqual(["Krimi", "fantasy"]);
    expect(readRecentSearches(s)).toEqual(["Krimi", "fantasy"]);
  });

  it("keeps only the last few", () => {
    const s = memory();
    for (let i = 0; i < RECENT_SEARCHES_MAX + 3; i++) rememberSearch(`q${i}`, s);
    const list = readRecentSearches(s);
    expect(list).toHaveLength(RECENT_SEARCHES_MAX);
    expect(list[0]).toBe(`q${RECENT_SEARCHES_MAX + 2}`);
  });

  it("ignores blank searches", () => {
    const s = memory();
    expect(rememberSearch("   ", s)).toEqual([]);
    expect(s.map.size).toBe(0);
  });

  it("clear forgets them all", () => {
    const s = memory({ [STORAGE_KEYS.recentSearches]: '["a","b"]' });
    clearRecentSearches(s);
    expect(readRecentSearches(s)).toEqual([]);
    expect(s.map.size).toBe(0);
  });

  it("treats broken or blocked storage as no history", () => {
    expect(readRecentSearches(memory({ [STORAGE_KEYS.recentSearches]: "{oops" }))).toEqual([]);
    expect(readRecentSearches(memory({ [STORAGE_KEYS.recentSearches]: '[1,"a",""]' }))).toEqual([
      "a",
    ]);
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readRecentSearches(blocked)).toEqual([]);
    expect(rememberSearch("krimi", blocked)).toEqual(["krimi"]);
    expect(() => clearRecentSearches(blocked)).not.toThrow();
  });
});
