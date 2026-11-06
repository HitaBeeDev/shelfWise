import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { COOKIES } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "@/lib/storage-keys";

import { BROWSER_STORAGE, PROCESSORS } from "./privacy";

describe("privacy policy: browser storage list", () => {
  it("names every cookie and storage key the app uses", () => {
    const listed = new Set(BROWSER_STORAGE.map((item) => item.name));
    const used = [
      ...Object.values(COOKIES),
      ...Object.values(STORAGE_KEYS).map((key) => (typeof key === "function" ? key("…") : key)),
    ];
    for (const name of used)
      expect(listed, `missing from the privacy policy: ${name}`).toContain(name);
    expect(listed.size).toBe(used.length);
  });

  it("contains only strictly necessary storage, so no consent notice is needed", () => {
    const optional = BROWSER_STORAGE.filter((item) => !item.necessary).map((item) => item.name);
    expect(
      optional,
      "Non-essential cookies/storage need a consent notice before they are set (CHECKLIST 4.6)",
    ).toEqual([]);
  });
});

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
