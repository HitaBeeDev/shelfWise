import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MobileSummaryBar } from "./MobileSummaryBar";

const NBSP = String.fromCharCode(0xa0);

describe("MobileSummaryBar", () => {
  it("starts closed: the amount to pay, a toggle for the summary, nothing mounted yet", () => {
    const html = renderToStaticMarkup(
      <MobileSummaryBar dueCents={3400}>
        <p>the summary</p>
      </MobileSummaryBar>,
    );
    expect(html).toContain("Show order summary");
    expect(html).toContain(`34,00${NBSP}€`);
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("the summary");
    // Only below lg: the sidebar shows it from there.
    expect(html).toMatch(/^<div class="[^"]*lg:hidden/);
    // The button controls the (hidden) panel.
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`id="${controls}" hidden=""`);
  });
});
