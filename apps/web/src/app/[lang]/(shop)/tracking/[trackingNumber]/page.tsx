import { Suspense } from "react";

import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client/T";
import { privateMetadata } from "@/i18n/server/private-metadata";

import { TrackingViewFromParams } from "./TrackingViewFromParams";

export const generateMetadata = privateMetadata("trackingPage.title");

export default function TrackingPage({ params }: PageProps<"/[lang]/tracking/[trackingNumber]">) {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-12 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">
        <T k="trackingPage.title" />
      </h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <TrackingViewFromParams params={params} />
      </Suspense>
    </div>
  );
}
