import { COOKIES } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "@/lib/storage-keys";

import { BROWSER_STORAGE } from "./privacy";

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
});
