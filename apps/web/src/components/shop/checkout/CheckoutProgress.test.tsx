import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CheckoutProgress } from "./CheckoutProgress";

const TITLES = ["Email", "Addresses", "Shipping method", "Review", "Payment"];

describe("CheckoutProgress", () => {
  it("names the step and fills the bar to it", () => {
    const html = renderToStaticMarkup(<CheckoutProgress current={1} titles={TITLES} />);
    expect(html).toContain("Step 2 of 5");
    expect(html).toContain("Addresses");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="2"');
    expect(html).toContain('aria-valuemax="5"');
    expect(html).toContain('aria-valuetext="Step 2 of 5: Addresses"');
    expect(html).toContain("width:40%");
  });

  it("is full on the last step and never runs past it", () => {
    const html = renderToStaticMarkup(<CheckoutProgress current={9} titles={TITLES} />);
    expect(html).toContain("Step 5 of 5");
    expect(html).toContain("width:100%");
  });
});
