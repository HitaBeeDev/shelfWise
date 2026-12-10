import { amountDue, BOOK_VAT_RATE_BPS, type Order, vatFromGross } from "@shelfwise/shared";

import { euro, MARGIN, PAGE_BOTTOM, percent, RIGHT } from "./invoice-layout.js";
import type { InvoicePages } from "./invoice-pages.js";
import type { PdfDocument } from "./pdf.js";

interface TotalLine {
  label: string;
  value: string;
  bold?: boolean;
  gray?: number;
}

/** Gift cards are listed as payment under the total, not as a discount. */
function totalLines(order: Order): TotalLine[] {
  const { totals } = order;
  const lines: TotalLine[] = [
    { label: "Zwischensumme Bücher", value: euro(totals.subtotalCents) },
    {
      label: `Versand (${order.shippingMethod === "EXPRESS" ? "Express" : "Standard"})`,
      value: totals.shippingCents === 0 ? "kostenlos" : euro(totals.shippingCents),
    },
  ];
  if (totals.shippingDiscountCents > 0) {
    lines.push({
      label: `Versandrabatt${order.promoCode ? ` (Code ${order.promoCode})` : ""}`,
      value: `−${euro(totals.shippingDiscountCents)}`,
    });
  }
  const net = totals.totalCents - totals.vatCents;
  lines.push(
    { label: "Gesamtbetrag (brutto)", value: euro(totals.totalCents), bold: true },
    { label: `Nettobetrag (${percent(BOOK_VAT_RATE_BPS)})`, value: euro(net), gray: 0.35 },
    {
      label: `enthaltene USt. ${percent(BOOK_VAT_RATE_BPS)}`,
      value: euro(totals.vatCents),
      gray: 0.35,
    },
  );
  if (totals.giftCardCents > 0) {
    lines.push({ label: "Bezahlt mit Gutschein", value: `−${euro(totals.giftCardCents)}` });
  }
  if (amountDue(totals) > 0 || totals.giftCardCents === 0) {
    lines.push({
      label: `Bezahlt mit ${order.payment?.label ?? "Kartenzahlung"}`,
      value: `−${euro(amountDue(totals))}`,
    });
  }
  lines.push({ label: "Offener Betrag", value: euro(0), bold: true });
  return lines;
}

/** Totals stay together on one page, followed by the legal notes. */
export function drawInvoiceTotals(
  pdf: PdfDocument,
  pages: InvoicePages,
  order: Order,
  from: number,
) {
  const lines = totalLines(order);
  const { totals } = order;
  let y = from;
  if (y + 20 + lines.length * 16 > PAGE_BOTTOM) {
    pages.next();
    y = 120;
  }
  y += 8;
  const labelX = 330;
  lines.forEach((line, i) => {
    if (line.label === "Gesamtbetrag (brutto)" || line.label === "Offener Betrag") {
      pdf.line(labelX, y - 11, RIGHT, y - 11, 0.6);
    }
    const style = { size: 9.5, bold: line.bold, gray: line.gray };
    pdf.text(labelX, y, line.label, style);
    pdf.text(RIGHT, y, line.value, { ...style, align: "right" });
    y += i === lines.length - 1 ? 0 : 16;
  });

  y += 34;
  if (y < PAGE_BOTTOM - 30) {
    pdf.text(
      MARGIN,
      y,
      "Bücher unterliegen der Buchpreisbindung (BuchPrG); Rabattcodes gelten nur für den Versand.",
      { size: 8, gray: 0.4 },
    );
    pdf.text(
      MARGIN,
      y + 12,
      `Die Umsatzsteuer ist im Preis enthalten (${percent(BOOK_VAT_RATE_BPS)}, ermittelt aus dem Bruttobetrag: ${euro(vatFromGross(totals.totalCents))}).`,
      { size: 8, gray: 0.4 },
    );
  }
}
