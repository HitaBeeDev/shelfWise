/** A one-page PDF with lines of text, for the demo's invoices and return labels. */
export function textPdf(lines: string[]): Uint8Array<ArrayBuffer> {
  // Latin-1 (WinAnsi) only: one character is one byte, so string lengths are byte offsets.
  const escape = (line: string) =>
    [...line.replaceAll("€", "EUR").replaceAll("•", "*")]
      .map((c) => (c.charCodeAt(0) > 255 || c.length > 1 ? "?" : c))
      .join("")
      .replace(/[\\()]/g, (c) => `\\${c}`);
  const text = lines.map((line) => `(${escape(line)}) Tj T*`).join("\n");
  const stream = `BT /F1 11 Tf 16 TL 56 780 Td\n${text}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
