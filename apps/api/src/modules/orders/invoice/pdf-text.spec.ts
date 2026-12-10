import { PdfDocument } from "./pdf.js";
import { fitText, textWidth } from "./pdf-text.js";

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
