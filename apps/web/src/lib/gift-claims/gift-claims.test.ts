import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "../storage-keys";
import { forgetClaimToken } from "./forget-claim-token";
import { readClaimTokens } from "./read-claim-tokens";
import { saveClaimToken } from "./save-claim-token";

const memory = () => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};

describe("gift claim tokens (this browser's undo)", () => {
  it("keeps one token per book, per shared list; the last one forgotten clears the key", () => {
    const s = memory();
    saveClaimToken("list-a", "p1", "t1", s);
    saveClaimToken("list-a", "p2", "t2", s);
    saveClaimToken("list-b", "p1", "t3", s);
    expect(readClaimTokens("list-a", s)).toEqual({ p1: "t1", p2: "t2" });
    forgetClaimToken("list-a", "p1", s);
    expect(readClaimTokens("list-a", s)).toEqual({ p2: "t2" });
    expect(readClaimTokens("list-b", s)).toEqual({ p1: "t3" });
    forgetClaimToken("list-b", "p1", s);
    expect(s.map.has(STORAGE_KEYS.giftClaims("list-b"))).toBe(false);
  });

  it("garbage or no storage reads as empty", () => {
    const s = memory();
    s.setItem(STORAGE_KEYS.giftClaims("x"), "[1,2]");
    expect(readClaimTokens("x", s)).toEqual({});
    s.setItem(STORAGE_KEYS.giftClaims("y"), "{not json");
    expect(readClaimTokens("y", s)).toEqual({});
    expect(readClaimTokens("z", undefined)).toEqual({});
  });
});
