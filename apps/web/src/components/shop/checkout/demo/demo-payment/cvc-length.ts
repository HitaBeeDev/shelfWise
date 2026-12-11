import { cardBrand } from "@shelfwise/shared";

export const cvcLength = (cardNumber: string) => (cardBrand(cardNumber) === "amex" ? 4 : 3);
