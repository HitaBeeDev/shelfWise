import { invoiceNumberFor, type Order } from "@shelfwise/shared";

import { drawInvoiceHeader } from "./invoice-header.js";
import {
  COL,
  DEMO_SELLER,
  euro,
  MARGIN,
  PAGE_BOTTOM,
  percent,
  RIGHT,
  ROW,
} from "./invoice-layout.js";
import { InvoicePages } from "./invoice-pages.js";
import { drawInvoiceTotals } from "./invoice-totals.js";
import { PdfDocument } from "./pdf.js";
import { fitText } from "./pdf-text.js";

export interface InvoiceInput {
  order: Order;
  /** The Leistungsdatum; falls back to the order date. */
  paidAt: string | null;
}

/**
 * Contains what § 14 (4) UStG requires of an invoice. Shipping follows the books' 7% rate
 * (DECISIONS D6), so one rate covers everything, and net and VAT are extracted from the
 * gross total. Gift cards are listed as payment under the total, not as a discount.
 * Deterministic: the same order always makes the same file.
 */
export function renderInvoice({ order, paidAt }: InvoiceInput): Buffer {
  const number = invoiceNumberFor(order.number);
  const pdf = new PdfDocument({ title: `Rechnung ${number}`, author: DEMO_SELLER.name });
  const pages = new InvoicePages(pdf);
  drawInvoiceHeader(pdf, order, number, paidAt);

  let y = pages.tableHeader(292);
  order.items.forEach((item, i) => {
    if (y + ROW > PAGE_BOTTOM) {
      pages.next();
      y = pages.tableHeader(120);
    }
    pdf.text(COL.pos, y, String(i + 1), { size: 9.5 });
    pdf.text(COL.item, y, fitText(item.title, COL.qty - COL.item - 40, 9.5, true), {
      size: 9.5,
      bold: true,
    });
    const detail = `${item.authorNames} · ${item.format === "HARDCOVER" ? "Gebunden" : "Taschenbuch"} · ISBN ${item.isbn}${item.gift ? " · Geschenkverpackung" : ""}`;
    pdf.text(COL.item, y + 11, fitText(detail, COL.qty - COL.item - 40, 8), { size: 8, gray: 0.4 });
    pdf.text(COL.qty, y, String(item.quantity), { size: 9.5, align: "right" });
    pdf.text(COL.unit, y, euro(item.unitPriceCents), { size: 9.5, align: "right" });
    pdf.text(COL.vat, y, percent(item.vatRateBps), { size: 9.5, align: "right" });
    pdf.text(COL.total, y, euro(item.lineTotalCents), { size: 9.5, align: "right" });
    pdf.line(MARGIN, y + 18, RIGHT, y + 18, 0.9);
    y += ROW;
  });

  drawInvoiceTotals(pdf, pages, order, y);
  return pdf.toBuffer();
}
