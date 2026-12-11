import { describe, expect, it } from "vitest";

import { llmsTxt } from "./llms-txt";

describe("/llms.txt", () => {
  const text = llmsTxt();

  it("follows llmstxt.org: a title, a summary quote, then sections", () => {
    expect(text.startsWith("# Shelfwise\n\n> ")).toBe(true);
    for (const section of ["## Browse and search", "## Buying", "## Returns", "## API"]) {
      expect(text).toContain(section);
    }
  });

  it("states the shop's real terms from its constants", () => {
    expect(text).toContain("Germany, Austria, Switzerland");
    expect(text).toContain("Standard €3.95 (2–4 working days, free from €25.00)");
    expect(text).toContain("Express €7.95 (next working day)");
    expect(text).toContain("14 days to withdraw");
    expect(text).toContain("include 7% VAT");
    expect(text).toContain("/search?q={query}");
    expect(text).toContain("/docs");
  });

  it("says it's a demo, so no agent tries to buy for real", () => {
    expect(text).toContain("payments are simulated");
  });
});
