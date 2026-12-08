import { Suspense, ViewTransition } from "react";

import { CheckoutHeader } from "@/components/shop/checkout/CheckoutHeader";
import { DemoBanner, DemoBannerSlim } from "@/components/shop/DemoBanner";
import { RouteHeader } from "@/components/shop/nav/RouteHeader";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { PAGE_TRANSITION } from "@/i18n/config";

/**
 * Page changes: the old page fades out quickly, the new one fades in while rising a few
 * pixels (React's <ViewTransition> on the browser's View Transitions API; browsers
 * without it just switch). Only navigations through the shop's links play it (they carry
 * the "page" type, see i18n/client `Link`): streamed sections, refreshes and the browser's
 * back button don't. Header and footer stay put. Reduced motion: no animation.
 */
const PAGE_TRANSITION_CSS = `
::view-transition-old(.page) { animation: 140ms cubic-bezier(0.4, 0, 1, 1) both page-out; }
::view-transition-new(.page) { animation: 360ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both page-in; }
/* A book's cover carried from the home gallery onto its own page (CoverZoom). */
::view-transition-group(.morph) { animation-duration: 500ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
@keyframes page-out { to { opacity: 0; } }
@keyframes page-in { from { opacity: 0; translate: 0 10px; } }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
`;

export default function ShopLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <style href="shop-page-transition" precedence="default">
        {PAGE_TRANSITION_CSS}
      </style>
      <Suspense fallback={<DemoBannerSlim />}>
        <DemoBanner />
      </Suspense>
      {/* Checkout gets its own focused header; every other page the shop's. */}
      <RouteHeader shop={<SiteHeader />} checkout={<CheckoutHeader />} />
      <main id="main" className="flex flex-1 flex-col">
        <ViewTransition update={{ [PAGE_TRANSITION]: "page", default: "none" }} default="none">
          <div className="flex flex-1 flex-col">{children}</div>
        </ViewTransition>
      </main>
      <SiteFooter />
    </>
  );
}
