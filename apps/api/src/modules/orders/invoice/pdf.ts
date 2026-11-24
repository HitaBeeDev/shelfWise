/*
 * ★ A tiny PDF writer (CHECKLIST 25.8, the invoice): PDF 1.4, A4 pages, the two standard
 * Helvetica fonts, text, lines and filled boxes. No dependency and no font files: the 14
 * standard fonts are built into every PDF reader, and WinAnsiEncoding covers German text
 * and the euro sign. Enough for a one-page invoice, and small enough to read: objects, a
 * content stream per page, the cross-reference table with each object's byte offset.
 */

export const A4 = { width: 595.28, height: 841.89 } as const;

/** Helvetica advance widths (1/1000 em), ASCII 32–126, from the standard AFM. */
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
  556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
  611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
  667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
  222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
/** Helvetica-Bold is a little wider; close enough for aligning and truncating. */
const BOLD_FACTOR = 1.06;

/** Unicode → WinAnsi (cp1252) for the characters an invoice uses; others become "?". */
const WIN_ANSI: Record<string, number> = {
  "€": 0x80,
  "„": 0x84,
  "…": 0x85,
  "‘": 0x91,
  "’": 0x92,
  "“": 0x93,
  "”": 0x94,
  "•": 0x95,
  "–": 0x96,
  "—": 0x97,
  // No minus sign in WinAnsi: the hyphen stands in.
  "−": 0x2d,
  "\u00a0": 0xa0,
};

function toWinAnsi(text: string): string {
  let out = "";
  for (const char of text.normalize("NFC")) {
    const code = char.codePointAt(0)!;
    if (WIN_ANSI[char] !== undefined) out += String.fromCharCode(WIN_ANSI[char]);
    else if (code >= 32 && code <= 255 && !(code >= 127 && code < 160)) out += char;
    else out += "?";
  }
  return out;
}

/** Text width in points. */
export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const char of toWinAnsi(text)) {
    const code = char.charCodeAt(0);
    units += code >= 32 && code <= 126 ? HELVETICA[code - 32]! : 556;
  }
  return (units * size * (bold ? BOLD_FACTOR : 1)) / 1000;
}

/** Cut a text to `maxWidth`, ending in "…". */
export function fitText(text: string, maxWidth: number, size: number, bold = false): string {
  if (textWidth(text, size, bold) <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && textWidth(`${cut}…`, size, bold) > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** A PDF string literal: `(`, `)` and `\` escaped. */
const literal = (text: string) => `(${toWinAnsi(text).replace(/[\\()]/g, (c) => `\\${c}`)})`;
const n = (value: number) => (Math.round(value * 100) / 100).toString();

export interface TextOptions {
  size?: number;
  bold?: boolean;
  /** `x` is the right edge for "right". */
  align?: "left" | "right";
  /** 0 (black) … 1 (white). */
  gray?: number;
}

/** Coordinates are from the top-left corner, in points (the PDF's own are from the bottom). */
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

  /** The finished file. */
  toBuffer(): Buffer {
    const objects: string[] = [];
    const add = (body: string) => objects.push(body); // the new length = 1-based object number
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

    // Byte offsets for the cross-reference table: everything is latin1, one byte a char.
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
