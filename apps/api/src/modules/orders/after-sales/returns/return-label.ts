import { type OrderReturn, RETURN_REASON_LABEL } from "@shelfwise/shared";

import { A4, PdfDocument } from "../../invoice/pdf.js";

/** A demo DHL return label: clearly not a real one. */
export function returnLabel(ret: OrderReturn, from: Record<string, string>): Buffer {
  const pdf = new PdfDocument({ title: `Return label ${ret.number}`, author: "Shelfwise (demo)" });
  const x = 70;
  pdf.box(x - 14, 60, A4.width - 2 * (x - 14), 360, 0.97);
  pdf.text(x, 90, "DHL Retoure (demo label)", { size: 18, bold: true });
  pdf.text(x, 108, "Not a real shipping label: Shelfwise is a portfolio project.", {
    size: 9,
    gray: 0.4,
  });
  pdf.text(x, 140, "From", { size: 9, gray: 0.4 });
  [from.fullName, from.line1, from.line2, `${from.postalCode ?? ""} ${from.city ?? ""}`]
    .filter(Boolean)
    .forEach((line, i) => pdf.text(x, 156 + i * 13, line!, { size: 11 }));
  pdf.text(330, 140, "To", { size: 9, gray: 0.4 });
  ["Shelfwise Retouren (Demo)", "Musterstraße 1", "10115 Berlin"].forEach((line, i) =>
    pdf.text(330, 156 + i * 13, line, { size: 11, bold: i === 0 }),
  );
  // Decorative, not a real barcode symbology.
  let bx = x;
  for (const char of ret.number.repeat(3)) {
    const code = char.charCodeAt(0);
    const w = 1 + (code % 3);
    pdf.box(bx, 250, w, 60, 0);
    bx += w + 1 + (code % 2);
    if (bx > A4.width - x) break;
  }
  pdf.text(x, 330, ret.number, { size: 14, bold: true });
  pdf.text(x, 360, `Order ${ret.orderNumber} · ${RETURN_REASON_LABEL[ret.reason]}`, { size: 10 });
  pdf.text(
    x,
    378,
    ret.items
      .map((i) => `${i.quantity} × ${i.title}`)
      .join(", ")
      .slice(0, 110),
    { size: 9, gray: 0.35 },
  );
  pdf.text(x, 450, "How to send it back", { size: 13, bold: true });
  [
    "1. Pack the books safely, with this page inside.",
    "2. Stick the label (top half) on the parcel, or show the return number at the counter.",
    "3. Hand it in at any DHL Packstation or Postfiliale within 14 days. Postage is on us.",
    "We refund you as soon as the parcel reaches us; you'll get an email at every step.",
  ].forEach((line, i) => pdf.text(x, 472 + i * 16, line, { size: 10 }));
  return pdf.toBuffer();
}
