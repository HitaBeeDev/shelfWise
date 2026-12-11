import { describe, expect, it } from "vitest";

import { firstName, nameScale } from "./EditionMasthead";

describe("masthead", () => {
  it("greets by first name, or not at all", () => {
    expect(firstName("Rosa Lindqvist")).toBe("Rosa");
    expect(firstName("  ")).toBeNull();
    expect(firstName(undefined)).toBeNull();
  });
  it("steps long names down so they never overflow", () => {
    expect(nameScale("Ana")).toBe("text-[1.06em]");
    expect(nameScale("Maximilianus")).toBe("text-[0.78em]");
    expect(nameScale("Wolfeschlegelsteinhausen")).toBe("text-[0.58em]");
  });
});
