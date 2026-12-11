import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { giftFromMessage } from "./GiftMessageField/gift-from-message";
import { GiftNote } from "./GiftNote/GiftNote";

describe("gift options (CHECKLIST 25.1)", () => {
  it("turns the typed message into gift options: trimmed, blank = no card", () => {
    expect(giftFromMessage("  Happy birthday!\nLove, Ada ")).toEqual({
      ok: true,
      gift: { message: "Happy birthday!\nLove, Ada" },
    });
    expect(giftFromMessage("   ")).toEqual({ ok: true, gift: { message: null } });
  });

  it("refuses what the API would refuse, with the message shown on the field", () => {
    expect(giftFromMessage("x".repeat(301))).toEqual({
      ok: false,
      error: "Keep the message under 300 characters",
    });
    expect(giftFromMessage("ding\u0007")).toEqual({
      ok: false,
      error: "Remove the special characters",
    });
  });

  it("shows 'Gift-wrapped' and the card's message, escaped; nothing for a normal line", () => {
    expect(renderToStaticMarkup(createElement(GiftNote, { gift: null }))).toBe("");
    const html = renderToStaticMarkup(
      createElement(GiftNote, { gift: { message: "Für dich <3" } }),
    );
    expect(html).toContain("Gift-wrapped");
    expect(html).toContain("Card message: ");
    expect(html).toContain("Für dich &lt;3");
    const noCard = renderToStaticMarkup(createElement(GiftNote, { gift: { message: null } }));
    expect(noCard).toContain("Gift-wrapped");
    expect(noCard).not.toContain("Card message");
  });
});
