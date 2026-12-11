import { describe, expect, it } from "vitest";

import { ACCOUNT_LINKS } from "../../AccountNav/ACCOUNT_LINKS";
import { EDITION_DESTINATIONS } from "./edition-nav-links";

describe("EditionNav", () => {
  it("reaches every account destination the sidebar does", () => {
    expect(new Set(EDITION_DESTINATIONS)).toEqual(new Set(ACCOUNT_LINKS.map((l) => l.href)));
  });
});
