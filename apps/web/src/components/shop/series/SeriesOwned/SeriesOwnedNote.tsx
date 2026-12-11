"use client";

import { Link } from "@/i18n/client/Link";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { formatVolumeNumbers } from "@/lib/series/format-volume-numbers";
import { seriesProgress, type VolumeRef } from "@/lib/series/series-progress";

import { useSeriesOwned } from "../use-series-owned";

/**
 */
export function SeriesOwnedNote({
  slug,
  volumes,
  missing,
}: {
  slug: string;
  volumes: readonly VolumeRef[];
  missing: readonly number[];
}) {
  const { positions } = useSeriesOwned(slug);
  const t = useT();
  const lang = useLang();
  const progress = seriesProgress(volumes, missing, positions);
  if (!progress) return null;
  return (
    <div className="grid gap-1 text-sm" role="status">
      <p className="font-medium text-success">
        {t("seriesPage.ownOf", { owned: progress.owned, total: progress.total })}{" "}
        <span className="font-normal text-ink-muted">
          ({formatVolumeNumbers([...positions], lang)})
        </span>
      </p>
      {progress.next?.slug && (
        <p className="text-ink">
          {t("seriesPage.nextForYou")}{" "}
          <Link
            href={routes.book(progress.next.slug)}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            {t("seriesPage.nextVolume", {
              position: progress.next.position,
              title: progress.next.title,
            })}
          </Link>
        </p>
      )}
    </div>
  );
}
