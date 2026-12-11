import type { CheckoutQuote } from "@shelfwise/shared";

export interface CheckoutCodes {
  promoCode?: string;
  giftCardCodes: string[];
  useStoreCredit: boolean;
}

export interface CodesPanelProps {
  codes: CheckoutCodes;
  onChange: (codes: CheckoutCodes) => void;
  quote: CheckoutQuote | undefined;
  storeCreditCents: number;
  /** The order exists: codes are part of it now. */
  locked: boolean;
}
