"use client";

import { useQuery } from "@tanstack/react-query";

import { TrackingTimeline } from "@/components/account/Shipments";
import { TrackingProgress } from "@/components/shop/support/TrackingProgress";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFormat, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";

/**
 * ★ A parcel's tracking page (CHECKLIST 25.9), the "tracking link" of the shipping email.
 * Public by tracking number, like a carrier's, so it shows no names or addresses. The
 * carrier is simulated; the page refreshes every 30 s while the parcel is on its way.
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
