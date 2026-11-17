import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TableOfContents } from "./TableOfContents";

const html = (entries: Parameters<typeof TableOfContents>[0]["entries"]) =>
  renderToStaticMarkup(createElement(TableOfContents, { entries, lang: "en" }));

describe("TableOfContents (CHECKLIST 25.1)", () => {
  it("shows nothing when the source has no contents", () => {
    expect(html([])).toBe("");
  });

  it("★ folds the list behind a summary with its length, nested lines indented", () => {
    const out = html([
      { level: 0, label: "I", title: "The Way of Physics", page: "1" },
      { level: 1, label: "1", title: "Modern Physics", page: "3" },
      { level: 0, label: null, title: "Epilogue", page: null },
    ]);
    expect(out).toMatch(/^<details/);
    expect(out).toContain("<summary");
    expect(out).toContain("3 entries");
    expect(out).toContain("Modern Physics");
    expect(out).toMatch(/<li class="[^"]*pl-5[^"]*">.*Modern Physics/);
    expect(out).toContain(", page </span>3</span>"); // its page, announced as one
  });
});
