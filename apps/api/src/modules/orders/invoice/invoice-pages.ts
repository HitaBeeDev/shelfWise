import { COL, DEMO_SELLER, MARGIN, RIGHT } from "./invoice-layout.js";
import { A4, type PdfDocument } from "./pdf.js";

/** Letterhead and footer on every page, and the page count they show. */
export class InvoicePages {
  private page = 1;

  constructor(private readonly pdf: PdfDocument) {
    this.frame();
  }

  /** A new page with its letterhead and footer. */
  next(): void {
    this.pdf.addPage();
    this.page++;
    this.frame();
  }

  /** The item table's column headings; returns where the first row goes. */
  tableHeader(y: number): number {
    const { pdf } = this;
    pdf.box(MARGIN - 6, y - 13, RIGHT - MARGIN + 12, 20, 0.94);
    const head = { size: 8.5, bold: true } as const;
    pdf.text(COL.pos, y, "Pos.", head);
    pdf.text(COL.item, y, "Artikel / Item", head);
    pdf.text(COL.qty, y, "Menge", { ...head, align: "right" });
    pdf.text(COL.unit, y, "Einzelpreis", { ...head, align: "right" });
    pdf.text(COL.vat, y, "USt.", { ...head, align: "right" });
    pdf.text(COL.total, y, "Gesamt", { ...head, align: "right" });
    return y + 24;
  }

  private frame(): void {
    const { pdf, page } = this;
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
  }
}
