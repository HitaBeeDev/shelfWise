"use client";

import type { ReactNode } from "react";

import { useShopPathname } from "@/i18n/client";

/** Paths that get the focused checkout header instead of the shop's. */
export const isFocusedCheckout = (pathname: string) =>
  pathname === "/checkout" || pathname.startsWith("/checkout/pay");

/**
 * Picks the header for the route: the checkout's focused one while paying, the shop's
 * everywhere else. Both are rendered on the server and passed in, so this only chooses.
 */
export function RouteHeader({ shop, checkout }: { shop: ReactNode; checkout: ReactNode }) {
  const pathname = useShopPathname();
  return <>{isFocusedCheckout(pathname) ? checkout : shop}</>;
}
