import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { resultDeliveryLine } from "./result-delivery-line";
import { ResultDelivery } from "./ResultDelivery";

// Berlin is UTC+1 in winter.
const berlin = (local: string) => new Date(`${local}+01:00`);

describe("delivery line on a search result (CHECKLIST 25.3)", () => {
  it("★ ships today before the cutoff, the next working day after it", () => {
    // Wednesday 18 Nov 2026
    expect(resultDeliveryLine(berlin("2026-11-18T13:59"))).toBe(
      "Ships today · arrives Fri 20 – Tue 24 Nov · demo",
    );
    expect(resultDeliveryLine(berlin("2026-11-18T14:00"))).toBe(
      "Ships Thu · arrives Mon 23 – Wed 25 Nov · demo",
    );
  });

  it("a weekend search ships on Monday", () => {
    expect(resultDeliveryLine(berlin("2026-11-21T10:00"))).toBe(
      "Ships Mon · arrives Wed 25 – Fri 27 Nov · demo",
    );
  });

  it("matches the book page's dates across a month end", () => {
    expect(resultDeliveryLine(berlin("2026-11-27T09:00"))).toBe(
      "Ships today · arrives Tue 1 – Thu 3 Dec · demo",
    );
  });

  it("renders a placeholder of the same height on the server, nothing when sold out", () => {
    expect(renderToStaticMarkup(createElement(ResultDelivery, { stock: 3 }))).toBe(
      '<p aria-hidden="true" class="h-4"></p>',
    );
    expect(renderToStaticMarkup(createElement(ResultDelivery, { stock: 0 }))).toBe("");
  });
});
