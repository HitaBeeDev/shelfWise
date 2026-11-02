import { describe, expect, it } from "vitest";

import { safeNext } from "./safe-next";

describe("safeNext (no open redirects after sign-in)", () => {
  it("keeps same-site paths, with query and hash", () => {
    expect(safeNext("/book/dune-paperback#reviews")).toBe("/book/dune-paperback#reviews");
    expect(safeNext("/search?q=krimi")).toBe("/search?q=krimi");
  });

  it("rejects other sites and protocol tricks", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "",
    ]) {
      expect(safeNext(bad)).toBe("/account");
    }
  });

  it("never sends people back to an auth page", () => {
    expect(safeNext("/auth/signin")).toBe("/account");
  });
});
