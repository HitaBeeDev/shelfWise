import type { Order } from "@shelfwise/shared";

import { COUNTRY, DEMO_SELLER, germanDate, MARGIN, RIGHT } from "./invoice-layout.js";
import type { PdfDocument } from "./pdf.js";

/** The buyer's address, the invoice facts and the heading above the item table. */
export function drawInvoiceHeader(
  pdf: PdfDocument,
  order: Order,
  number: string,
  paidAt: string | null,
): void {
  const buyer = order.billingAddress ?? order.shippingAddress;
  // Sender line above the buyer, as for a windowed envelope.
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
}
