import { addressHandlers } from "./addresses";
import { adminHandlers } from "./admin";
import { afterSalesHandlers } from "./after-sales";
import { authHandlers } from "./auth";
import { bookshelfHandlers } from "./bookshelf";
import { cartHandlers } from "./cart";
import { catalogHandlers } from "./catalog";
import { collectionHandlers } from "./collections";
import { orderHandlers } from "./orders";
import { paymentHandlers } from "./payments";
import { personalHandlers } from "./personal";
import { searchHandlers } from "./search";
import { specialOrderHandlers } from "./special-orders";

/** Every contract endpoint, mocked, for the website's tests (`msw/node`, mocks/node.ts). */
export const handlers = [
  ...catalogHandlers,
  ...collectionHandlers,
  ...personalHandlers,
  ...bookshelfHandlers,
  ...addressHandlers,
  ...searchHandlers,
  ...authHandlers,
  ...cartHandlers,
  ...orderHandlers,
  ...paymentHandlers,
  ...afterSalesHandlers,
  ...specialOrderHandlers,
  ...adminHandlers,
];
