import { GIFT_CARD_DESIGN_STYLE, type GiftCardDesign } from "@shelfwise/shared";

import type { MessageKey } from "@/i18n/messages/messages.types";

/**
 * The card's colours are shared with the email (GIFT_CARD_DESIGN_STYLE). Every text colour
 * is 4.5:1 or more.
 */
export const STUDIO: Record<
  GiftCardDesign,
  {
    card: string;
    text: string;
    accent: string;
    dot: string;
    stage: string;
    stageText: string;
    name: MessageKey;
    heavy: MessageKey;
    italic: MessageKey;
  }
> = {
  classic: {
    ...GIFT_CARD_DESIGN_STYLE.classic,
    dot: "#dc412c",
    stage: "#909dec",
    stageText: "#171714",
    name: "giftStudio.design.classic",
    heavy: "giftPreview.headA",
    italic: "giftPreview.headB",
  },
  bold: {
    ...GIFT_CARD_DESIGN_STYLE.bold,
    dot: "#171714",
    stage: "#e6c3b8",
    stageText: "#171714",
    name: "giftStudio.design.bold",
    heavy: "giftPage.give",
    italic: "giftPage.story",
  },
  literary: {
    ...GIFT_CARD_DESIGN_STYLE.literary,
    dot: "#dc412c",
    stage: "#dce780",
    stageText: "#171714",
    name: "giftStudio.design.literary",
    heavy: "giftStudio.literaryA",
    italic: "giftStudio.literaryB",
  },
  curious: {
    ...GIFT_CARD_DESIGN_STYLE.curious,
    dot: "#dc412c",
    stage: "#202940",
    stageText: "#f3f0e7",
    name: "giftStudio.design.curious",
    heavy: "giftStudio.curiousA",
    italic: "giftStudio.curiousB",
  },
};
