import { sameAddress } from "@shelfwise/shared";
import { expect, it } from "vitest";

it("sameAddress ignores case, spacing and an empty second line", () => {
  const a = {
    fullName: "Ada Lovelace",
    line1: "Torstr. 1",
    postalCode: "10119",
    city: "Berlin",
    country: "DE" as const,
  };
  expect(sameAddress(a, { ...a, fullName: "  ada  LOVELACE ", line2: "" })).toBe(true);
  expect(sameAddress(a, { ...a, line2: "c/o Babbage" })).toBe(false);
  expect(sameAddress(a, { ...a, country: "AT" })).toBe(false);
});
