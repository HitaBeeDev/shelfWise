import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { VatLine } from "./VatLine";

/** Intl puts a no-break space between amount and "€". */
const NBSP = String.fromCharCode(0xa0);
const SRC = new URL("../../", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "mocks" ? [] : sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** "Includes 7% VAT: 0,98 €" / "darin enthalten 7% MwSt.". */
describe("VatLine", () => {
  const text = (html: string) => html.replace(/<[^>]+>/g, "").replaceAll(NBSP, " ");

  it("shows the VAT contained in the total in the page's language, the amount formatted for Germany", () => {
    const html = renderToStaticMarkup(
      <dl>
        <VatLine vatCents={98} />
      </dl>,
    );
    expect(text(html)).toBe("Includes 7% VAT0,98 €");
    expect(text(renderToStaticMarkup(<VatLine vatCents={1234} />))).toMatch(/12,34 €$/);
  });

  it("is the one place the line is written: checkout, confirmation and order page all use it", () => {
    const files = sources(SRC).map((path) => ({
      file: relative(SRC, path),
      source: readFileSync(path, "utf8"),
    }));
    // The label comes from one message, rendered in one component.
    const labels = files.filter(
      (f) => f.file.endsWith(".tsx") && f.source.includes('"vat.contained"'),
    );
    expect(labels.map((f) => f.file)).toEqual(["components/shop/VatLine.tsx"]);
    for (const page of [
      "components/shop/checkout/OrderSummary/OrderTotalsList.tsx",
      "components/shop/checkout/OrderConfirmation/ConfirmationItems.tsx",
      "components/account/order-detail/OrderDetailTotals.tsx",
    ]) {
      expect(files.find((f) => f.file === page)!.source).toMatch(
        /<VatLine vatCents=\{[\w.]+\.vatCents\} \/>/,
      );
    }
  });
});
