import { GIFT_CARD_DESIGN_STYLE, GIFT_CARD_DESIGNS } from "@shelfwise/shared";

import { renderGiftCard } from "./gift-card.js";

const props = {
  recipientName: "Mia",
  senderName: "Rosa",
  message: "Happy reading!",
  amountCents: 2500,
  code: "SWGC-AAAA-BBBB-CCCC",
  expiresOn: "2029-12-31",
  shopUrl: "http://localhost:3000",
};

describe("gift card email", () => {
  it.each(GIFT_CARD_DESIGNS)(
    "draws the card in the design it was bought with (%s)",
    async (design) => {
      const { html, text } = await renderGiftCard({ ...props, design });
      const style = GIFT_CARD_DESIGN_STYLE[design];
      expect(html).toContain(`background-color:${style.card}`);
      expect(html).toContain(style.headline[0]);
      expect(html).toContain(style.headline[1]);
      expect(text).toContain("SWGC-AAAA-BBBB-CCCC");
      expect(text).toContain("For Mia");
    },
  );
});
