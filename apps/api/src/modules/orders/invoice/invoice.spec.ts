import type { Order } from "@shelfwise/shared";

import { renderInvoice } from "./invoice.js";
import { fitText, PdfDocument, textWidth } from "./pdf.js";

const order: Order = {
  id: "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  number: "SW-2026-000042",
  status: "PAID",
  cancelReason: null,
  email: "ada@example.com",
  items: [
    {
      id: "i1",
      productId: null,
      productSlug: null,
      title: "Die Verwandlung (Schöne Ausgabe)",
      authorNames: "Franz Kafka",
      format: "HARDCOVER",
      isbn: "9783150000001",
      coverId: null,
      quantity: 2,
      unitPriceCents: 1200,
      lineTotalCents: 2400,
      vatRateBps: 700,
      gift: null,
    },
  ],
  totals: {
    subtotalCents: 2400,
    shippingCents: 795,
    shippingDiscountCents: 398,
    vatCents: 183,
    totalCents: 2797,
    giftCardCents: 1000,
  },
  currency: "EUR",
  shippingAddress: {
    fullName: "Ada Lovelace",
    line1: "Torstraße 1",
    postalCode: "10119",
    city: "Berlin",
    country: "DE",
  },
  billingAddress: null,
  deliveryPoint: null,
  deliveryNote: null,
  shippingMethod: "EXPRESS",
  promoCode: "EXPRESS50",
  payment: { method: "paypal", label: "PayPal" },
  trackingNumber: null,
  shipments: [],
  cancelledLines: [],
  history: [
    { status: "PENDING", at: "2026-11-24T10:00:00.000Z" },
    { status: "PAID", at: "2026-11-24T10:01:00.000Z" },
  ],
  createdAt: "2026-11-24T10:00:00.000Z",
};

/** The text a reader would extract (our streams are uncompressed, WinAnsi). */
const text = (pdf: Buffer) => pdf.toString("latin1");

describe("renderInvoice", () => {
  it("★ is a well-formed PDF: header, every object at its xref offset, trailer", () => {
    const pdf = renderInvoice({ order, paidAt: "2026-11-24T10:01:00.000Z" });
    const raw = text(pdf);
    expect(raw.startsWith("%PDF-1.4")).toBe(true);
    expect(raw.trimEnd().endsWith("%%EOF")).toBe(true);
    const startxref = Number(/startxref\n(\d+)/.exec(raw)![1]);
    expect(raw.slice(startxref, startxref + 4)).toBe("xref");
    const offsets = [...raw.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) =>
      Number(m[1]),
    );
    expect(offsets.length).toBeGreaterThan(5);
    offsets.forEach((offset, i) =>
      expect(raw.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true),
    );
  });

  it("has what § 14 UStG asks for, and keeps the discount on the shipping", () => {
    const raw = text(renderInvoice({ order, paidAt: "2026-11-24T10:01:00.000Z" }));
    for (const part of [
      "(Rechnung)",
      "RE-2026-000042",
      "SW-2026-000042",
      "USt-IdNr. DE000000000 \\(Demo\\)",
      "Ada Lovelace",
      "Torstra\xDFe 1",
      "ISBN 9783150000001",
      "24.11.2026",
      "Versandrabatt \\(Code EXPRESS50\\)",
      "enthaltene USt. 7 %",
      "Bezahlt mit Gutschein",
      "Bezahlt mit PayPal",
    ]) {
      expect(raw, part).toContain(part);
    }
    // Euro sign in WinAnsi (0x80), German number format.
    expect(raw).toContain("27,97\xA0\x80");
    expect(raw).toContain("-10,00\xA0\x80"); // the minus sign, in WinAnsi
  });
});

describe("pdf text helpers", () => {
  it("measure Helvetica and cut long titles with an ellipsis", () => {
    expect(textWidth("iiii", 10)).toBeLessThan(textWidth("MMMM", 10));
    const cut = fitText("A very long book title that will not fit in the column", 100, 10);
    expect(cut.endsWith("…")).toBe(true);
    expect(textWidth(cut, 10)).toBeLessThanOrEqual(100);
  });

  it("escapes parentheses and backslashes in text", () => {
    const pdf = new PdfDocument({ title: "t", author: "a" });
    pdf.text(10, 10, "a (b) \\ c");
    expect(pdf.toBuffer().toString("latin1")).toContain("(a \\(b\\) \\\\ c) Tj");
  });
});
