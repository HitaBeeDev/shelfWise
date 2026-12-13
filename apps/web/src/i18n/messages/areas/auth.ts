import { authDemoGuest } from "./auth/demo-guest";
import { authGeneral } from "./auth/general";
import { authTheShopS } from "./auth/the-shop-s";
import { authTheShopS2 } from "./auth/the-shop-s-2";

/** Sign in, register, password reset, email confirmation. */
export const auth = {
  ...authGeneral,
  ...authTheShopS,
  ...authTheShopS2,
  ...authDemoGuest,
};
