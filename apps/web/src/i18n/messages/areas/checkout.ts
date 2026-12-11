import { checkoutCodes } from "./checkout/codes";
import { checkoutConfirmation } from "./checkout/confirmation";
import { checkoutPages } from "./checkout/pages";
import { checkoutSteps } from "./checkout/steps";
import { checkoutWhatHappensNext } from "./checkout/what-happens-next";

/** Checkout, payment and the order confirmation. */
export const checkout = {
  ...checkoutPages,
  ...checkoutSteps,
  ...checkoutCodes,
  ...checkoutConfirmation,
  ...checkoutWhatHappensNext,
};
