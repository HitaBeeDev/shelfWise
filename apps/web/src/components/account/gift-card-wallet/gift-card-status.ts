import type { GiftCardStatus } from "@shelfwise/shared";

import type { MessageKey } from "@/i18n/messages/messages.types";

export const GIFT_CARD_STATUS: Record<
  GiftCardStatus,
  { label: MessageKey; tone: "success" | "neutral" | "warning" | "danger" }
> = {
  ACTIVE: { label: "giftStatus.ACTIVE", tone: "success" },
  SCHEDULED: { label: "giftStatus.SCHEDULED", tone: "warning" },
  USED_UP: { label: "giftStatus.USED_UP", tone: "neutral" },
  EXPIRED: { label: "giftStatus.EXPIRED", tone: "danger" },
};
