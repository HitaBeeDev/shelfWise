import { Suspense } from "react";

import { DemoBanner, DemoBannerBody } from "@/components/shop/DemoBanner";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<DemoBannerBody />}>
        <DemoBanner />
      </Suspense>
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
