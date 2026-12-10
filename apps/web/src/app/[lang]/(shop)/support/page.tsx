import { Suspense } from "react";

import { SelfServiceTiles } from "@/components/shop/support/SelfServiceTiles";
import { SupportMasthead } from "@/components/shop/support/SupportMasthead";
import { SupportMotion } from "@/components/shop/support/SupportMotion";
import { Skeleton } from "@/components/ui/Skeleton";
import { staticPageMetadata } from "@/i18n/staticPageMetadata";
import { routes } from "@/lib/routes";

import { ContactFormFromSearchParams } from "./ContactFormFromSearchParams";

export const generateMetadata = staticPageMetadata(
  routes.support(),
  "contact.title",
  "contact.description",
);

export default function SupportPage({ searchParams }: PageProps<"/[lang]/support">) {
  return (
    <div className="mx-auto grid w-full max-w-[50rem] gap-7 px-6 pt-6 pb-16 sm:pt-8">
      <SupportMotion />
      <SupportMasthead />
      <div data-sp-body="" className="grid gap-8">
        <SelfServiceTiles />
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
          <ContactFormFromSearchParams searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
