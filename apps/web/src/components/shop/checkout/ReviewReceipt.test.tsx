import { type CartItem, orderTotals } from "@shelfwise/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ReviewReceipt } from "./ReviewReceipt";

const NBSP = String.fromCharCode(0xa0);

const item = {
  id: "line-1",
  product: {
    title: "The Left Hand of Darkness",
    format: "PAPERBACK",
    authorNames: "Ursula K. Le Guin",
    coverId: null,
    coverUrl: null,
    genre: { slug: "science-fiction" },
  },
  quantity: 2,
  unitPriceCents: 1100,
  lineTotalCents: 2200,
  notice: null,
  previousUnitPriceCents: null,
  gift: null,
} as unknown as CartItem;

const address = {
  fullName: "Rosa Leser",
  line1: "Hauptstr. 1",
  postalCode: "10115",
  city: "Berlin",
  country: "DE" as const,
};

// Tuesday 1 December 2026, 10:00 in Berlin: dispatched today.
const NOW = Date.parse("2026-12-01T09:00:00Z");

describe("ReviewReceipt", () => {
  it("shows the books, the total with its VAT, the delivery date, address, payment and email", () => {
    const totals = orderTotals(2200, "STANDARD");
    const html = renderToStaticMarkup(
      <ReviewReceipt
        items={[item]}
        totals={totals}
        method="STANDARD"
        email="rosa@example.de"
        deliverTo={address}
        billingAddress={null}
        now={NOW}
      />,
    );
    expect(html).toContain("The Left Hand of Darkness");
    expect(html).toContain("Qty 2");
    expect(html).toContain(`22,00${NBSP}€`);
    // Under €25: standard shipping costs €3.95, so the total is €25.95.
    expect(html).toContain(`25,95${NBSP}€`);
    expect(html).toContain("Includes 7% VAT");
    // 2–4 working days from Tue 1 Dec.
    expect(html).toContain("Thu 3 – Mon 7 Dec");
    expect(html).toContain("Hauptstr. 1, 10115 Berlin, Germany");
    expect(html).toContain("The same");
    expect(html).toContain(`25,95${NBSP}€, paid in the next step`);
    expect(html).toContain("rosa@example.de");
  });

  it("says when gift cards cover everything, and names the pickup point", () => {
    const totals = orderTotals(3000, "STANDARD", { giftCardCents: 3000 });
    const html = renderToStaticMarkup(
      <ReviewReceipt
        items={[item]}
        totals={totals}
        method="STANDARD"
        deliverTo={address}
        pickupPoint="Packstation"
        now={NOW}
      />,
    );
    expect(html).toContain("Pick up at (Packstation)");
    expect(html).toContain(`30,00${NBSP}€ from your gift cards`);
    expect(html).toContain("Nothing more to pay");
    expect(html).not.toContain("paid in the next step");
  });
});
