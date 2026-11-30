import type { Cart } from "@shelfwise/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CartSummary } from "./CartSummary";

/** Intl puts a no-break space between amount and "€". */
const NBSP = String.fromCharCode(0xa0);
const euro = (s: string) => `${s}${NBSP}€`;
/** Text without tags, ordinary whitespace collapsed (the no-break spaces kept). */
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/[ \t\n]+/g, " ");
const cart = (subtotalCents: number, itemCount: number) =>
  ({ items: [], itemCount, subtotalCents }) as unknown as Cart;

describe("CartSummary", () => {
  it("adds standard shipping below the free threshold and shows the total with its VAT", () => {
    const out = text(renderToStaticMarkup(<CartSummary cart={cart(1890, 1)} />));
    expect(out).toContain(`Subtotal (1 book) ${euro("18,90")}`);
    expect(out).toContain(`Standard shipping ${euro("3,95")}`);
    expect(out).toContain(`Estimated total ${euro("22,85")}`);
    // 7% included in the gross total: 2285 × 7 / 107 = 149.
    expect(out).toMatch(new RegExp(`inkl\\. 7% MwSt\\. \\( ?${euro("1,49")} ?\\)`));
  });

  it("says free from the threshold on, so the total is the subtotal", () => {
    const out = text(renderToStaticMarkup(<CartSummary cart={cart(3400, 2)} />));
    expect(out).toContain("Standard shipping Free");
    expect(out).toContain(`Estimated total ${euro("34,00")}`);
    expect(out).not.toContain("Shipping is added at checkout");
  });
});
