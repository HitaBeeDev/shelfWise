import { Suspense, ViewTransition } from "react";

import { CheckoutHeader } from "@/components/shop/checkout/CheckoutHeader";
import { DemoBanner, DemoBannerSlim } from "@/components/shop/DemoBanner";
import { PageTransitionMotion } from "@/components/shop/nav/PageTransitionMotion";
import { RouteHeader } from "@/components/shop/nav/RouteHeader";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { PAGE_TRANSITION } from "@/i18n/config";

export default function ShopLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <PageTransitionMotion />
      <Suspense fallback={<DemoBannerSlim />}>
        <DemoBanner />
      </Suspense>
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
