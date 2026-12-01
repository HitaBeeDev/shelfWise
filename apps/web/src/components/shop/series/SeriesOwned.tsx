"use client";

import { Link, useLang, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { formatVolumeNumbers, seriesProgress, type VolumeRef } from "@/lib/series";

import { useSeriesOwned } from "./use-series-owned";

/**
 * At the top of the series page, signed in (from paid orders): "You own 2 of 5 (1–2)",
 * and the next volume to read as a link (CHECKLIST §4.9).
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

/** A small "You own this" over a card, for a volume, box set or companion book bought. */
export function OwnedMark({
  slug,
  workId,
  positions,
}: {
  slug: string;
  workId: string;
  /** The volume numbers this card stands for (one, or a box set's). */
  positions: readonly number[];
}) {
  const owned = useSeriesOwned(slug);
  const t = useT();
  const mine =
    owned.workIds.has(workId) ||
    (positions.length > 0 && positions.every((p) => owned.positions.has(p)));
  if (!mine) return null;
  return (
    <p className="text-xs font-medium text-success">
      <span aria-hidden>✓ </span>
      {t("seriesPage.youOwnThis")}
    </p>
  );
}
