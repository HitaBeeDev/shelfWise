"use client";

import { TRACKING_EVENT_LABEL } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { TrackingTimeline } from "@/components/account/Shipments";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { formatDate } from "@/lib/order-status";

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
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) {
    return <ErrorState error={query.error} title="We couldn't find this parcel" />;
  }
  const t = query.data;
  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">
          {t.carrier} · <span className="font-mono">{t.trackingNumber}</span>
        </p>
        <p className="font-serif text-3xl">{TRACKING_EVENT_LABEL[t.status]}</p>
        {t.status !== "DELIVERED" && (
          <p className="text-sm text-ink-muted">
            Estimated delivery {formatDate(t.estimatedDelivery.earliest)}
            {t.estimatedDelivery.latest !== t.estimatedDelivery.earliest &&
              `–${formatDate(t.estimatedDelivery.latest)}`}
          </p>
        )}
      </section>
      <TrackingTimeline events={t.events} />
      <p className="text-xs text-ink-muted">
        Demo shop: this carrier is simulated and fast-forwarded. No parcel is on its way.
      </p>
    </div>
  );
}
