import type { BookDetail } from "@shelfwise/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OtherFormats } from "../OtherFormats";
import { availability } from "./availability";
import { StockState } from "./StockState";

const label = (stock: number, outOfPrint: boolean) =>
  renderToStaticMarkup(createElement(StockState, { stock, outOfPrint })).replace(/<[^>]+>/g, "");

describe("temporarily unavailable vs out of print (CHECKLIST 25.1)", () => {
  it("★ 0 stock is temporarily unavailable unless staff marked the edition out of print", () => {
    expect(availability(0, false)).toBe("TEMPORARILY_UNAVAILABLE");
    expect(availability(0, true)).toBe("OUT_OF_PRINT");
    expect(availability(2, true)).toBe("LAST_COPIES");
    expect(availability(2, false)).toBe("LOW_STOCK");
    expect(availability(20, false)).toBe("IN_STOCK");
  });

  it("says so in words, not only with the dot's colour", () => {
    expect(label(0, false)).toBe("Temporarily unavailable");
    expect(label(0, true)).toBe("Out of print");
    expect(label(1, true)).toBe("Out of print: the last copy");
    expect(label(3, true)).toBe("Out of print: last 3 copies");
    expect(label(3, false)).toBe("Only 3 left");
    expect(label(9, false)).toBe("In demo stock");
  });

  it("tells the formats apart in the Formats list", () => {
    const edition = (slug: string, stock: number, outOfPrint: boolean) => ({
      id: slug,
      slug,
      isbn: "9780000000001",
      format: "HARDCOVER" as const,
      language: "en" as const,
      priceCents: 2000,
      stock,
      outOfPrint,
    });
    const book = {
      ...edition("paperback", 0, false),
      format: "PAPERBACK",
      otherEditions: [edition("hardcover", 0, true)],
    } as unknown as BookDetail;
    const html = renderToStaticMarkup(createElement(OtherFormats, { book }));
    expect(html).toContain(" · temporarily unavailable");
    expect(html).toContain(" · out of print");
  });
});
