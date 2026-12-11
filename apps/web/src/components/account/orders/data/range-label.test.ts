import { expect, it } from "vitest";

import { rangeLabel } from "./range-label";

const words = { any: "Any date", from: "From", until: "Until" };
const f = (d: string) => d.slice(5);

it("names the range by what is set", () => {
  expect(rangeLabel(undefined, undefined, f, words)).toBe("Any date");
  expect(rangeLabel("2026-12-01", undefined, f, words)).toBe("From 12-01");
  expect(rangeLabel(undefined, "2026-12-07", f, words)).toBe("Until 12-07");
  expect(rangeLabel("2026-12-01", "2026-12-07", f, words)).toBe("12-01 – 12-07");
});
