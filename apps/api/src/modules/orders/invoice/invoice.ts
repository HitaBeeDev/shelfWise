import {
  type Address,
  amountDue,
  BOOK_VAT_RATE_BPS,
  invoiceNumberFor,
  type Order,
  vatFromGross,
} from "@shelfwise/shared";

import { A4, fitText, PdfDocument } from "./pdf.js";

/**
 * The seller on the invoice. Made up for the portfolio demo (the real Impressum comes
 * from the web app's env); the invoice says on every page that it isn't a tax document.
 */
export const DEMO_SELLER = {
  name: "Shelfwise Buchhandlung (Demo)",
  street: "Musterstraße 1",
  postalCity: "10115 Berlin",
  country: "Deutschland",
  vatId: "DE000000000 (Demo)",
  email: "rechnung@shelfwise.test",
} as const;

const euro = (cents: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
const germanDate = (iso: string) => iso.slice(0, 10).split("-").reverse().join(".");
const percent = (bps: number) => `${bps / 100} %`;

const COUNTRY: Record<Address["country"], string> = {
  DE: "Deutschland",
  AT: "Österreich",
  CH: "Schweiz",
};

const MARGIN = 56;
const RIGHT = A4.width - MARGIN;
/** Columns of the item table: x positions (right edges for numbers). */
const COL = { pos: MARGIN, item: MARGIN + 28, qty: 360, unit: 430, vat: 475, total: RIGHT };
const ROW = 30;
const PAGE_BOTTOM = A4.height - 110;

export interface InvoiceInput {
  order: Order;
  /** Leistungsdatum: when the money was taken (PAID), else the order date. */
  paidAt: string | null;
}

/**
 * ★ The invoice (Rechnung, CHECKLIST 25.8) as a PDF. It has what § 14 (4) UStG asks of an
 * invoice: the seller's and buyer's names and addresses, the seller's VAT id, the date, a
 * unique sequential invoice number (from the order number), quantity and kind of every
 * item, the delivery date, the net amount per VAT rate, the rate and the tax. Books are
 * 7%; shipping follows the books (DECISIONS D6), so one rate covers the whole invoice.
 *
 * Prices are gross (fixed book prices), so the net and the VAT are taken out of the gross
 * total with the one VAT rule (`vatFromGross`). A promo code reduced the shipping, never a
 * book (Buchpreisbindung); gift cards are a payment, listed under the total, not a
 * discount. Pure: the same order always makes the same file.
 */
export function renderInvoice({ order, paidAt }: InvoiceInput): Buffer {
  const number = invoiceNumberFor(order.number);
  const pdf = new PdfDocument({ title: `Rechnung ${number}`, author: DEMO_SELLER.name });
  const buyer = order.billingAddress ?? order.shippingAddress;
  let page = 1;

  const pageFrame = () => {
    // Letterhead
    pdf.text(MARGIN, 64, "Shelfwise", { size: 22, bold: true });
    pdf.text(MARGIN, 80, "Independent bookshop · portfolio demo", { size: 9, gray: 0.4 });
    pdf.text(RIGHT, 56, DEMO_SELLER.name, { size: 8, align: "right", gray: 0.35 });
    pdf.text(RIGHT, 67, DEMO_SELLER.street, { size: 8, align: "right", gray: 0.35 });
    pdf.text(RIGHT, 78, DEMO_SELLER.postalCity, { size: 8, align: "right", gray: 0.35 });
    pdf.text(RIGHT, 89, `USt-IdNr. ${DEMO_SELLER.vatId}`, { size: 8, align: "right", gray: 0.35 });
    // Footer, every page
    pdf.line(MARGIN, A4.height - 72, RIGHT, A4.height - 72);
    pdf.text(
      MARGIN,
      A4.height - 58,
      `${DEMO_SELLER.name} · ${DEMO_SELLER.street} · ${DEMO_SELLER.postalCity} · ${DEMO_SELLER.email}`,
      { size: 7.5, gray: 0.4 },
    );
    pdf.text(
      MARGIN,
      A4.height - 47,
      "DEMO: Shelfwise is a portfolio project. This is not a valid invoice or tax document; nothing was charged.",
      { size: 7.5, gray: 0.4 },
    );
    pdf.text(RIGHT, A4.height - 58, `Seite ${page}`, { size: 7.5, gray: 0.4, align: "right" });
  };

  const tableHeader = (y: number) => {
    pdf.box(MARGIN - 6, y - 13, RIGHT - MARGIN + 12, 20, 0.94);
    const head = { size: 8.5, bold: true } as const;
    pdf.text(COL.pos, y, "Pos.", head);
    pdf.text(COL.item, y, "Artikel / Item", head);
    pdf.text(COL.qty, y, "Menge", { ...head, align: "right" });
    pdf.text(COL.unit, y, "Einzelpreis", { ...head, align: "right" });
    pdf.text(COL.vat, y, "USt.", { ...head, align: "right" });
    pdf.text(COL.total, y, "Gesamt", { ...head, align: "right" });
    return y + 24;
  };

  pageFrame();

  // Buyer (sender line above it, as in a windowed envelope)
  pdf.text(MARGIN, 130, `${DEMO_SELLER.name} · ${DEMO_SELLER.street} · ${DEMO_SELLER.postalCity}`, {
    size: 7,
    gray: 0.45,
  });
  const buyerLines = [
    buyer.fullName,
    buyer.line1,
    ...(buyer.line2 ? [buyer.line2] : []),
    `${buyer.postalCode} ${buyer.city}`,
    COUNTRY[buyer.country],
  ];
  buyerLines.forEach((line, i) => pdf.text(MARGIN, 148 + i * 13, line, { size: 10 }));

  // Invoice facts
  const facts: [string, string][] = [
    ["Rechnungsnummer", number],
    ["Rechnungsdatum", germanDate(paidAt ?? order.createdAt)],
    ["Leistungsdatum", germanDate(paidAt ?? order.createdAt)],
    ["Bestellnummer", order.number],
    ["Bestelldatum", germanDate(order.createdAt)],
  ];
  facts.forEach(([label, value], i) => {
    pdf.text(360, 148 + i * 13, label, { size: 9, gray: 0.35 });
    pdf.text(RIGHT, 148 + i * 13, value, { size: 9, align: "right" });
  });

  pdf.text(MARGIN, 248, "Rechnung", { size: 18, bold: true });
  pdf.text(MARGIN + 92, 248, "Invoice", { size: 11, gray: 0.45 });
  pdf.text(
    MARGIN,
    266,
    "Vielen Dank für Ihre Bestellung. Wir berechnen Ihnen folgende Lieferung:",
    { size: 9.5 },
  );

  let y = tableHeader(292);
  order.items.forEach((item, i) => {
    if (y + ROW > PAGE_BOTTOM) {
      pdf.addPage();
      page++;
      pageFrame();
      y = tableHeader(120);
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

  // Totals, kept together on one page
  const { totals } = order;
  const lines: { label: string; value: string; bold?: boolean; gray?: number }[] = [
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

  if (y + 20 + lines.length * 16 > PAGE_BOTTOM) {
    pdf.addPage();
    page++;
    pageFrame();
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

  return pdf.toBuffer();
}
