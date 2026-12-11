import { paymentGeneral } from "./payment/general";
import { paymentGeneral2 } from "./payment/general-2";
import { paymentShippingMethod } from "./payment/shipping-method";

/** The payment step: Stripe, the simulated demo provider and its dialogs, pickup points. */
export const payment = {
  ...paymentGeneral,
  ...paymentGeneral2,
  ...paymentShippingMethod,
};
