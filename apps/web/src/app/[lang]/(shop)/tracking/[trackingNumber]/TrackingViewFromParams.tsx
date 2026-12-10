import { TrackingView } from "@/components/shop/support/TrackingView";

type Params = PageProps<"/[lang]/tracking/[trackingNumber]">["params"];

export async function TrackingViewFromParams({ params }: { params: Params }) {
  return <TrackingView trackingNumber={decodeURIComponent((await params).trackingNumber)} />;
}
