import { DISMISSED_MAX } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { addDismissed, clearDismissed, readDismissed, removeDismissed } from "./dismissed";
import { STORAGE_KEYS } from "./storage-keys";

const memory = () => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};

describe("guest not-interested list", () => {
  it("newest first, no duplicates, capped; undo and clear remove", () => {
    const s = memory();
    addDismissed("a", s);
    addDismissed("b", s);
    addDismissed("a", s);
    expect(readDismissed(s)).toEqual(["a", "b"]);
    removeDismissed("a", s);
    expect(readDismissed(s)).toEqual(["b"]);
    for (let i = 0; i < DISMISSED_MAX + 5; i++) addDismissed(`x${i}`, s);
    expect(readDismissed(s)).toHaveLength(DISMISSED_MAX);
    clearDismissed(s);
    expect(s.map.has(STORAGE_KEYS.dismissed)).toBe(false);
  });

  it("garbage reads as empty", () => {
    const s = memory();
    s.setItem(STORAGE_KEYS.dismissed, "{oops");
    expect(readDismissed(s)).toEqual([]);
    expect(readDismissed(undefined)).toEqual([]);
  });
});
