import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GiftCardArt } from "./GiftCardPreview";

const NBSP = String.fromCharCode(0xa0);
const base = { amountCents: 2500, recipientName: "", senderName: "", design: "classic" as const };

describe("GiftCardArt", () => {
  it("shows what's typed: value and names", () => {
    const html = renderToStaticMarkup(
      <GiftCardArt {...base} recipientName="Mia" senderName="Rosa" />,
    );
    expect(html).toContain(`25,00${NBSP}€`);
    expect(html).toContain("For Mia");
    expect(html).toContain("From Rosa");
  });

  it("is never blank: placeholders for empty names", () => {
    const html = renderToStaticMarkup(<GiftCardArt {...base} />);
    expect(html).toContain("For someone special");
    expect(html).toContain("From you");
  });

  it("draws each design in its own colours and words", () => {
    const classic = renderToStaticMarkup(<GiftCardArt {...base} />);
    expect(classic).toContain("background-color:#202940");
    expect(classic).toContain("One more");
    const bold = renderToStaticMarkup(<GiftCardArt {...base} design="bold" />);
    expect(bold).toContain("background-color:#dc412c");
    expect(bold).toContain("Give a");
    const curious = renderToStaticMarkup(<GiftCardArt {...base} design="curious" />);
    expect(curious).toContain("Stay");
  });
});
