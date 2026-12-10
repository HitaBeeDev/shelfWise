import { order } from "./invoice.fixture.js";
import { renderInvoice } from "./invoice.js";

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
