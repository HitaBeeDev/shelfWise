import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { PROCESSORS } from "./privacy";

describe("privacy policy: processors", () => {
  // docs/PRIVACY.md: entity, DPA, transfer basis and retention behind each line of the page.
  const register = readFileSync(
    fileURLToPath(new URL("../../../../docs/PRIVACY.md", import.meta.url)),
    "utf8",
  );
  /** First column of the register's processor table. */
  const registered = [...register.matchAll(/^\| ([^|]+?) +\| .+\| \[[ x]\] +\|$/gm)].map(
    ([, name]) => name,
  );

  it("lists the same processors as the register in docs/PRIVACY.md", () => {
    expect(registered.sort()).toEqual(PROCESSORS.map((p) => p.name).sort());
  });
});
