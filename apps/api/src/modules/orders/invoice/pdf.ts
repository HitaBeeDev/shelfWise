/*
 * A minimal PDF 1.4 writer with no dependency or font files: the standard Helvetica fonts
 * are built into every reader, and WinAnsiEncoding covers German text and the euro sign.
 */

import { literal, n, textWidth } from "./pdf-text.js";

export const A4 = { width: 595.28, height: 841.89 } as const;

export interface TextOptions {
  size?: number;
  bold?: boolean;
  /** `x` is the right edge for "right". */
  align?: "left" | "right";
  /** 0 is black, 1 white. */
  gray?: number;
}

/** Coordinates are from the top-left, in points; PDF's own origin is the bottom-left. */
export class PdfDocument {
  private readonly pages: string[][] = [];
  private current: string[] = [];

  constructor(private readonly info: { title: string; author: string }) {
    this.addPage();
  }

  addPage(): void {
    this.current = [];
    this.pages.push(this.current);
  }

  text(x: number, y: number, value: string, options: TextOptions = {}): void {
    const size = options.size ?? 10;
    const left = options.align === "right" ? x - textWidth(value, size, options.bold) : x;
    this.current.push(
      `${n(options.gray ?? 0)} g BT /${options.bold ? "F2" : "F1"} ${n(size)} Tf ${n(left)} ${n(
        A4.height - y,
      )} Td ${literal(value)} Tj ET`,
    );
  }

  line(x1: number, y1: number, x2: number, y2: number, gray = 0.8, width = 0.6): void {
    this.current.push(
      `${n(gray)} G ${n(width)} w ${n(x1)} ${n(A4.height - y1)} m ${n(x2)} ${n(A4.height - y2)} l S`,
    );
  }

  box(x: number, y: number, width: number, height: number, gray = 0.95): void {
    this.current.push(
      `${n(gray)} g ${n(x)} ${n(A4.height - y - height)} ${n(width)} ${n(height)} re f`,
    );
  }

  toBuffer(): Buffer {
    const objects: string[] = [];
    const add = (body: string) => objects.push(body); // returns the 1-based object number
    const catalog = add("<< /Type /Catalog /Pages 2 0 R >>");
    const pagesIndex = add(""); // filled once the page objects exist
    const regular = add(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    );
    const bold = add(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    );
    const kids: number[] = [];
    for (const ops of this.pages) {
      const stream = ops.join("\n");
      const content = add(
        `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
      );
      kids.push(
        add(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] ` +
            `/Resources << /Font << /F1 ${regular} 0 R /F2 ${bold} 0 R >> >> /Contents ${content} 0 R >>`,
        ),
      );
    }
    objects[pagesIndex - 1] =
      `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
    const info = add(
      `<< /Title ${literal(this.info.title)} /Author ${literal(this.info.author)} /Producer (Shelfwise) >>`,
    );

    // latin1 throughout, so byte offsets equal character offsets.
    let file = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
    const offsets: number[] = [];
    objects.forEach((body, i) => {
      offsets.push(file.length);
      file += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = file.length;
    file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) file += `${String(offset).padStart(10, "0")} 00000 n \n`;
    file += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(file, "latin1");
  }
}
