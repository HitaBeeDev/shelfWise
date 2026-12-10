import { describe, expect, it } from "vitest";

import { LEGAL_COPY } from "./legal-copy";

describe("legal copy", () => {
  it("names the processors in both languages", () => {
    expect(LEGAL_COPY.en.providersText).toContain("{names}");
    expect(LEGAL_COPY.de.providersText).toContain("{names}");
  });
});
