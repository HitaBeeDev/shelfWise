import { commonOrderStatesCustomer } from "./common/order-states-customer";
import { commonTheDiscoverMenu } from "./common/the-discover-menu";
import { commonUiPrimitives } from "./common/ui-primitives";

/** Shared words: buttons, states, labels used across the shop. */
export const common = {
  ...commonTheDiscoverMenu,
  ...commonUiPrimitives,
  ...commonOrderStatesCustomer,
};
