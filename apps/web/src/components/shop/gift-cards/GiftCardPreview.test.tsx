import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GiftCardPreview } from "./GiftCardPreview";

const NBSP = String.fromCharCode(0xa0);
const base = {
  amountCents: 2500,
  recipientName: "",
  senderName: "",
  message: "",
  deliverOn: "2026-12-01",
  today: "2026-12-01",
};

describe("GiftCardPreview", () => {
  it("shows what's typed: value, names, message", () => {
    const html = renderToStaticMarkup(
      <GiftCardPreview {...base} recipientName="Mia" senderName="Rosa" message="Happy reading!" />,
    );
    expect(html).toContain(`25,00${NBSP}€`);
    expect(html).toContain("For Mia");
    expect(html).toContain("From Rosa");
    expect(html).toContain("“Happy reading!”");
    expect(html).toContain("emailed as soon as you&#x27;ve paid");
  });

  it("is never blank: placeholders for empty names, the day for a later send", () => {
    const html = renderToStaticMarkup(<GiftCardPreview {...base} deliverOn="2026-12-24" />);
    expect(html).toContain("For someone special");
    expect(html).toContain("From you");
    expect(html).toContain("emailed on 24 December 2026");
  });
});
