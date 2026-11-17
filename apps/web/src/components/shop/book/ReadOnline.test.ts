import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ReadOnline } from "./ReadOnline";

const html = (value: Parameters<typeof ReadOnline>[0]["value"]) =>
  renderToStaticMarkup(createElement(ReadOnline, { value, title: "The Awakening" }));

describe("ReadOnline (CHECKLIST 25.1)", () => {
  it("shows nothing when there's nothing to read", () => {
    expect(html(null)).toBe("");
  });

  it("★ links a public-domain book to read free, in a new tab, leaking nothing", () => {
    const out = html({ access: "full", url: "https://archive.org/details/awakening0000chop_v1b6" });
    expect(out).toContain('href="https://archive.org/details/awakening0000chop_v1b6"');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain("Read it free");
    expect(out).toContain("Public domain");
  });

  it("says a loan needs an Internet Archive account before the click", () => {
    const out = html({ access: "borrow", url: "https://archive.org/details/redqueen0000vict" });
    expect(out).toContain("Borrow it free");
    expect(out).toContain("Internet Archive account");
  });
});
