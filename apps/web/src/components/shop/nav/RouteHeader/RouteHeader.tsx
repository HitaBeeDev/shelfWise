"use client";

import type { ReactNode } from "react";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";

import { isFocusedCheckout } from "./is-focused-checkout";

/**
 * Both headers are rendered on the server and passed in, so this only chooses.
 */
export function RouteHeader({ shop, checkout }: { shop: ReactNode; checkout: ReactNode }) {
  const pathname = useShopPathname();
  return <>{isFocusedCheckout(pathname) ? checkout : shop}</>;
}
