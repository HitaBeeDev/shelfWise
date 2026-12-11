"use client";

import type { Shipment } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { Link, useLang, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

export function ShipmentLine({ shipment }: { shipment: Shipment }) {
  const t = useT();
  const lang = useLang();
  return (
    <p className="text-sm">
      {t(`tracking.${shipment.status}`)}
      {shipment.status !== "DELIVERED" &&
        ` · ${t("overview.expected", {
          range: formatDayRange(
            shipment.estimatedDelivery.earliest,
            shipment.estimatedDelivery.latest,
            lang,
          ),
        })}`}{" "}
      ·{" "}
      <Link
        href={routes.tracking(shipment.trackingNumber)}
        className="underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        {t("edition.journal.track")}
      </Link>
    </p>
  );
}
