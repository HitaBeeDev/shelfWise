import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CheckoutProgress } from "./CheckoutProgress";

const TITLES = ["Contact", "Address", "Delivery", "Review", "Payment"];

describe("CheckoutProgress", () => {
  it("marks the current step and lets only finished steps be chosen", () => {
    const html = renderToStaticMarkup(
      <CheckoutProgress current={2} titles={TITLES} onSelect={() => undefined} />,
    );
    expect(html).toContain('aria-label="Checkout progress"');
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).toMatch(/<li aria-current="step">[\s\S]*Delivery/);
    expect(html.match(/\(done\)/g)).toHaveLength(2);
  });

  it("never runs past the last step", () => {
    const html = renderToStaticMarkup(<CheckoutProgress current={9} titles={TITLES} />);
    expect(html).toMatch(/<li aria-current="step">(?:(?!<li).)*Payment/);
    expect(html).not.toContain("<button");
  });
});
