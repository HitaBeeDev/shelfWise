/** Paths that get the focused checkout header instead of the shop's. */
export const isFocusedCheckout = (pathname: string) =>
  pathname === "/checkout" || pathname.startsWith("/checkout/pay");
