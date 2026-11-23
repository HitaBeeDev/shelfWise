import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FreeShippingProgress } from "./FreeShippingProgress";

/** Intl puts a no-break space between amount and "€". */
const NBSP = String.fromCharCode(0xa0);

describe("FreeShippingProgress", () => {
  it("names what's left and fills the bar to the subtotal", () => {
    const html = renderToStaticMarkup(<FreeShippingProgress subtotalCents={1890} />);
    expect(html).toContain(`6,10${NBSP}€</span> more for free standard shipping.`);
    expect(html).toContain('aria-valuenow="1890"');
    expect(html).toContain('aria-valuemax="2500"');
    expect(html).toContain("width:75%");
  });

  it("says free once the threshold is reached", () => {
    const html = renderToStaticMarkup(<FreeShippingProgress subtotalCents={2500} />);
    expect(html).toContain("Standard shipping is free.");
    expect(html).toContain('aria-valuenow="2500"');
    expect(html).toContain("width:100%");
  });
});
