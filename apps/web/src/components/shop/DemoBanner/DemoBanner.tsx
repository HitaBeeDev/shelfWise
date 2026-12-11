"use client";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";

import { DemoBannerBody } from "./DemoBannerBody";
import { DemoBannerSlim } from "./DemoBannerSlim";

/**
 * Never dismissible, so nobody can mistake it for a real shop (DECISIONS D6).
 */
export function DemoBanner() {
  const pathname = useShopPathname();
  return pathname.startsWith("/checkout") ? <DemoBannerBody /> : <DemoBannerSlim />;
}
