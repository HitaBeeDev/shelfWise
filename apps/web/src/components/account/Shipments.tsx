"use client";

import type { Shipment, TrackingEvent } from "@shelfwise/shared";

import { TrackingProgress } from "@/components/shop/support/TrackingProgress";
import { Badge } from "@/components/ui/Badge";
import { Link, useFormat, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import { INTL_LOCALE, type Locale } from "@/i18n/config";
import { routes } from "@/lib/routes";

const TONE = {
  LABEL_CREATED: "neutral",
  PICKED_UP: "neutral",
  IN_TRANSIT: "accent",
  DELAYED: "warning",
  OUT_FOR_DELIVERY: "accent",
  FAILED_ATTEMPT: "warning",
  DELIVERED: "success",
} as const;

const time = (iso: string, lang: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  }).format(new Date(iso));

/** A parcel's events, newest first (a delay or missed delivery says what happens next). */
export function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  const t = useT();
  const lang = useLang();
  const localize = useLocalizeMessage();
  return (
    <ol className="grid gap-3 border-l border-line pl-4">
      {[...events].reverse().map((e, i) => (
        <li key={`${e.kind}-${e.at}`} className="relative grid gap-0.5 text-sm">
          <span
            aria-hidden
            className={`absolute top-1.5 -left-[1.3rem] size-2 rounded-full ${i === 0 ? "bg-accent" : "bg-line-strong"}`}
          />
          <span className="font-medium text-ink">{t(`tracking.${e.kind}`)}</span>
          <span className="text-xs text-ink-muted">
            {time(e.at, lang)} · {localize(e.location)}
          </span>
          {e.detail && <span className="text-xs text-ink">{localize(e.detail)}</span>}
        </li>
      ))}
    </ol>
  );
}

/**
 * ★ The order's parcels (CHECKLIST 25.9): carrier, tracking link, estimated delivery,
 * status (out for delivery, delayed, missed), the books in each when the order was split.
 */
export function Shipments({ shipments }: { shipments: Shipment[] }) {
  const t = useT();
  const format = useFormat();
  if (shipments.length === 0) return null;
  return (
    <section aria-labelledby="shipments-heading" className="grid gap-3">
      <h2 id="shipments-heading" className="font-serif text-xl">
        {shipments.length > 1
          ? t("shipments.parcels", { count: shipments.length })
          : t("shipments.one")}
      </h2>
      <ul className="grid gap-4">
        {shipments.map((s, i) => (
          <li key={s.id} className="grid gap-3 rounded-md border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                {shipments.length > 1 && (
                  <span className="font-medium">{t("shipments.parcel", { n: i + 1 })}</span>
                )}
                {s.carrier} ·{" "}
                <Link
                  href={routes.tracking(s.trackingNumber)}
                  className="font-mono text-accent underline-offset-4 hover:underline"
                >
                  {s.trackingNumber}
                </Link>
              </p>
              <Badge variant={TONE[s.status]}>{t(`tracking.${s.status}`)}</Badge>
            </div>
            <p className="text-sm text-ink-muted">
              {s.status === "DELIVERED"
                ? t("shipments.delivered", { date: format.date(s.events.at(-1)!.at) })
                : t("shipments.estimated", {
                    date:
                      s.estimatedDelivery.earliest === s.estimatedDelivery.latest
                        ? format.date(s.estimatedDelivery.earliest)
                        : `${format.date(s.estimatedDelivery.earliest)}–${format.date(s.estimatedDelivery.latest)}`,
                  })}
            </p>
            <TrackingProgress status={s.status} />
            {shipments.length > 1 && (
              <p className="text-xs text-ink-muted">
                {s.items.map((it) => `${it.quantity} × ${it.title}`).join(", ")}
              </p>
            )}
            <details>
              <summary className="cursor-pointer text-sm text-accent select-none">
                {t("shipments.history")}
              </summary>
              <div className="pt-3">
                <TrackingTimeline events={s.events} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-muted">{t("shipments.demo")}</p>
    </section>
  );
}
