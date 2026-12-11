"use client";

import type { BookSeries } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { seriesPlace } from "@/lib/series/series-place";

import { link } from "./SeriesLine.constants";

export function SeriesEyebrow({ series }: { series: BookSeries }) {
  const lang = useLang();
  const t = useT();
  return (
    <p className="text-sm text-ink-muted">
      <Link href={routes.series(series.slug)} className={`font-medium text-accent ${link}`}>
        {series.name}
      </Link>{" "}
      · {series.kind === "companion" ? t("series.companion") : seriesPlace(series, lang)}
    </p>
  );
}
