import type { Metadata } from "next";
import { Suspense } from "react";

import { TrackingView } from "@/components/shop/support/TrackingView";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Track your parcel",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/tracking/[trackingNumber]">;

async function View({ params }: Pick<Props, "params">) {
  return <TrackingView trackingNumber={decodeURIComponent((await params).trackingNumber)} />;
}

export default function TrackingPage({ params }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-12 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">Track your parcel</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <View params={params} />
      </Suspense>
    </div>
  );
}
