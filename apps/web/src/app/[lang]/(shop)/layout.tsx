import { Suspense, ViewTransition } from "react";

import { CheckoutHeader } from "@/components/shop/checkout/CheckoutHeader";
import { DemoBanner } from "@/components/shop/DemoBanner/DemoBanner";
import { DemoBannerSlim } from "@/components/shop/DemoBanner/DemoBannerSlim";
import { PageTransitionMotion } from "@/components/shop/nav/PageTransitionMotion";
import { RouteHeader } from "@/components/shop/nav/RouteHeader/RouteHeader";
import { SiteFooter } from "@/components/shop/SiteFooter/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { PAGE_TRANSITION } from "@/i18n/config/config.constants";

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
