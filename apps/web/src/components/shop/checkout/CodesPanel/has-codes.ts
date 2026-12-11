import { CheckoutCodes } from "./CodesPanel.types";

export const hasCodes = (codes: CheckoutCodes) =>
  Boolean(codes.promoCode) || codes.giftCardCodes.length > 0 || codes.useStoreCredit;
