"use client";

import { useQuery } from "@tanstack/react-query";

import { TrackingTimeline } from "@/components/account/Shipments/TrackingTimeline";
import { TrackingProgress } from "@/components/shop/support/TrackingProgress/TrackingProgress";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";

/**
 * Public by tracking number, like a carrier's, so it shows no names or addresses.
 */
export function TrackingView({ trackingNumber }: { trackingNumber: string }) {
  const query = useQuery({
    queryKey: ["tracking", trackingNumber],
    queryFn: ({ signal }) => endpoint("tracking.get", { params: { trackingNumber }, signal }),
    refetchInterval: (q) => (q.state.data?.status === "DELIVERED" ? false : 30_000),
    retry: false,
  });
  const t = useT();
  const format = useFormat();
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) {
    return <ErrorState error={query.error} title={t("trackingPage.notFound")} />;
  }
  const parcel = query.data;
  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">
          {parcel.carrier} · <span className="font-mono">{parcel.trackingNumber}</span>
        </p>
        <p className="font-serif text-3xl">{t(`tracking.${parcel.status}`)}</p>
        {parcel.status !== "DELIVERED" && (
          <p className="text-sm text-ink-muted">
            {t("trackingPage.estimated", {
              date:
                parcel.estimatedDelivery.latest !== parcel.estimatedDelivery.earliest
                  ? `${format.date(parcel.estimatedDelivery.earliest)}–${format.date(parcel.estimatedDelivery.latest)}`
                  : format.date(parcel.estimatedDelivery.earliest),
            })}
          </p>
        )}
        <div className="mt-4">
          <TrackingProgress status={parcel.status} />
        </div>
      </section>
      <TrackingTimeline events={parcel.events} />
      <p className="text-xs text-ink-muted">{t("trackingPage.demo")}</p>
    </div>
  );
}
