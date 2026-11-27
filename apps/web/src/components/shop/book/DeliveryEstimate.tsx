"use client";

import { deliveryEstimate, DISPATCH_CUTOFF_HOUR } from "@shelfwise/shared";

import { Link, useLang, useRich, useT } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { useCurrentMinute } from "@/lib/use-current-minute";

const formats = (lang: Locale) => ({
  dayFormat: new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }),
  dayOnly: new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
  }),
});
const FORMATS = { en: formats("en"), de: formats("de") };

/** `YYYY-MM-DD` → "Thu 19 Nov" (the estimate's days are already Berlin days). */
const at = (date: string) => new Date(`${date}T12:00:00Z`);

/** "Thu 19 Nov", "Fri 20 – Tue 24 Nov", or "Mon 30 Nov – Wed 2 Dec". */
export function formatDayRange(earliest: string, latest: string, lang: Locale = "en"): string {
  const { dayFormat, dayOnly } = FORMATS[lang];
  if (earliest === latest) return dayFormat.format(at(earliest));
  const sameMonth = earliest.slice(0, 7) === latest.slice(0, 7);
  const start = (sameMonth ? dayOnly : dayFormat).format(at(earliest));
  return `${start} – ${dayFormat.format(at(latest))}`;
}

/** The words shown for an order placed at `now`. Pure, for tests. */
export function deliveryLines(now: Date, lang: Locale = "en") {
  const t = getT(lang);
  const standard = deliveryEstimate(now, "STANDARD");
  const express = deliveryEstimate(now, "EXPRESS");
  return {
    order: standard.dispatchToday
      ? t("delivery.orderBy", { hour: DISPATCH_CUTOFF_HOUR })
      : t("delivery.orderToday"),
    standard: formatDayRange(standard.earliest, standard.latest, lang),
    express: formatDayRange(express.earliest, express.latest, lang),
  };
}

/**
 * "Order by 14:00 today, arrives Fri 20 – Tue 24 Nov" for the edition on the page. Each
 * format is its own page, so switching format shows that edition's estimate, or none when
 * it's sold out.
 */
export function DeliveryEstimate({ stock }: { stock: number }) {
  // The page is cached, so the date can't come from the server render: the browser works
  // it out after hydration and again each minute (the cutoff passes, midnight comes).
  const minute = useCurrentMinute();
  const lang = useLang();
  const t = useT();
  const rich = useRich();
  if (stock === 0) return null;

  // Same height before and after hydration, so nothing below jumps.
  if (minute === null) return <div aria-hidden className="h-10" />;

  const lines = deliveryLines(new Date(minute), lang);
  return (
    <div className="grid min-h-10 content-center text-sm text-pretty">
      <p className="text-ink">
        {rich(
          "delivery.arrives",
          { b: <strong className="font-semibold" /> },
          { order: lines.order, range: lines.standard },
        )}
      </p>
      <p className="text-ink-muted">
        {t("delivery.express", { range: lines.express })} ·{" "}
        <Link
          href={routes.shipping()}
          className="underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current"
        >
          {t("delivery.options")}
        </Link>
      </p>
    </div>
  );
}
