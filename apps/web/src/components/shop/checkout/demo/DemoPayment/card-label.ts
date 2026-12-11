import { CARD_BRAND_LABEL, cardBrand } from "@shelfwise/shared";

import type { TFunction } from "@/i18n/messages/messages.types";

export function cardBrandLabel(t: TFunction, cardNumber: string) {
  const brand = cardBrand(cardNumber);
  return brand === "unknown" ? t("card.brand.unknown") : CARD_BRAND_LABEL[brand];
}
