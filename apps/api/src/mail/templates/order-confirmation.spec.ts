import { order, plain, shopUrl } from "./order-confirmation.fixture.js";
import { renderOrderConfirmation } from "./order-confirmation.js";

describe("order confirmation email", () => {
  it("shows the order as stored: lines, shipping, total and the VAT it contains", async () => {
    const { subject, html, text } = await renderOrderConfirmation({
      order,
      orderUrl: null,
      shopUrl,
    });
    expect(subject).toBe("Your Shelfwise order SW-2026-000123 is confirmed");
    for (const part of [plain(html), plain(text)]) {
      expect(part).toContain("SW-2026-000123");
      expect(part).toContain("Ada Lovelace");
      expect(part).toContain("25,98 €"); // the line
      expect(part).toContain("3,95 €"); // shipping
      expect(part).toContain("29,93 €"); // total
      expect(part).toContain("darin enthalten 7% MwSt.");
      expect(part).toContain("1,96 €"); // VAT contained, not added
      expect(part).toContain("10119 Berlin");
    }
    expect(html).toContain('lang="de"');
  });

  it("escapes what customers and the catalog typed", async () => {
    const { html } = await renderOrderConfirmation({ order, orderUrl: null, shopUrl });
    expect(html).not.toContain("<deluxe>");
    expect(html).toContain("&lt;deluxe&gt;");
  });

  it("links a signed-in customer to their order page; a guest gets no dead link", async () => {
    const url = `${shopUrl}/account/orders/SW-2026-000123`;
    expect((await renderOrderConfirmation({ order, orderUrl: url, shopUrl })).html).toContain(
      `href="${url}"`,
    );
    const guest = await renderOrderConfirmation({ order, orderUrl: null, shopUrl });
    expect(guest.html).not.toContain("/account/orders");
    expect(guest.text).not.toContain("See your order");
  });

  it("says which books are gift-wrapped, with the card's message escaped", async () => {
    const gift = {
      ...order,
      items: [{ ...order.items[0]!, gift: { message: "Alles Gute <3" } }],
    };
    const { html, text } = await renderOrderConfirmation({ order: gift, orderUrl: null, shopUrl });
    expect(plain(text)).toContain("Gift-wrapped, with a card: “Alles Gute <3”");
    expect(plain(html)).toContain("Alles Gute &lt;3");
    const noCard = { ...order, items: [{ ...order.items[0]!, gift: { message: null } }] };
    const plainWrap = await renderOrderConfirmation({ order: noCard, orderUrl: null, shopUrl });
    expect(plain(plainWrap.text)).toContain("Gift-wrapped");
    expect(plainWrap.text).not.toContain("card");
    expect((await renderOrderConfirmation({ order, orderUrl: null, shopUrl })).text).not.toContain(
      "Gift",
    );
  });

  it("says Free for free shipping", async () => {
    const free = { ...order, totals: { ...order.totals, shippingCents: 0, totalCents: 2598 } };
    expect((await renderOrderConfirmation({ order: free, orderUrl: null, shopUrl })).text).toMatch(
      /Shipping\s+Free/,
    );
  });

  it("greets the buyer and shows a separate billing address (CHECKLIST 25.7)", async () => {
    const billed = {
      ...order,
      billingAddress: {
        fullName: "Grace Hopper",
        line1: "Ringstraße 2",
        postalCode: "1010",
        city: "Wien",
        country: "AT" as const,
      },
    };
    const { html, text } = await renderOrderConfirmation({
      order: billed,
      orderUrl: null,
      shopUrl,
    });
    expect(plain(html)).toContain("Hello Grace Hopper");
    expect(text).toMatch(/Shipping to\s+Ada Lovelace/);
    expect(text).toMatch(/Billing address\s+Grace Hopper/);
    const same = await renderOrderConfirmation({ order, orderUrl: null, shopUrl });
    expect(same.text).not.toContain("Billing address");
  });

  it("shows the note for the driver and links the right of withdrawal (CHECKLIST 25.7, 25.9)", async () => {
    const noted = { ...order, deliveryNote: "Leave it with <Meier> at no. 5" };
    const { html, text } = await renderOrderConfirmation({ order: noted, orderUrl: null, shopUrl });
    expect(text).toMatch(/Note for the driver\s+Leave it with <Meier> at no\. 5/);
    expect(html).toContain("&lt;Meier&gt;");
    expect(html).toContain(`${shopUrl}/widerruf`);
  });
});
