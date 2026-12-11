import type { SeriesDetail } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import type { TFunction } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function SeriesOrderNav({
  series,
  reading,
  t,
}: {
  series: SeriesDetail;
  reading: boolean;
  t: TFunction;
}) {
  const orders = [
    ["publication", t("seriesPage.publication"), routes.series(series.slug)],
    ["reading", t("seriesPage.reading"), routes.series(series.slug, "reading")],
  ] as const;
  return (
    <nav aria-label={t("seriesPage.order")} className="flex gap-1 text-sm">
      {orders.map(([key, label, href]) => (
        <Link
          key={key}
          href={href}
          scroll={false}
          aria-current={(reading ? "reading" : "publication") === key ? "page" : undefined}
          className={cn(
            "rounded-full border border-line-strong px-3 py-1 text-ink hover:bg-surface-sunken",
            "focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
