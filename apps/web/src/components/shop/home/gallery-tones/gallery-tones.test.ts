import { describe, expect, it } from "vitest";

import { assignTones } from "./assign-tones";
import { TONES } from "./gallery-tones.constants";

describe("assignTones", () => {
  it("gives each genre its first choice when it is free", () => {
    expect(assignTones(["historical", "biography", "literary"])).toEqual([
      TONES.midnight,
      TONES.clay,
      TONES.lavender,
    ]);
  });

  it("never repeats an environment in the row, even for the same genre", () => {
    const tones = assignTones([
      "historical",
      "mystery",
      "biography",
      "historical",
      "literary",
      "biography",
    ]);
    expect(new Set(tones).size).toBe(6);
    expect(tones[3]).toBe(TONES.parchment);
    expect(tones[5]).toBe(TONES.olive);
  });

  it("falls back to any free environment for an unknown genre", () => {
    const [tone] = assignTones(["poetry"]);
    expect(Object.values(TONES)).toContain(tone);
  });
});
