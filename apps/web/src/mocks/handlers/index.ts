import { adminHandlers } from "./admin";
import { authHandlers } from "./auth";
import { cartHandlers } from "./cart";
import { catalogHandlers } from "./catalog";
import { orderHandlers } from "./orders";
import { searchHandlers } from "./search";

/** Every contract endpoint, mocked. Used by the mock server and by tests (`msw/node`). */
export const handlers = [
  ...catalogHandlers,
  ...searchHandlers,
  ...authHandlers,
  ...cartHandlers,
  ...orderHandlers,
  ...adminHandlers,
];
