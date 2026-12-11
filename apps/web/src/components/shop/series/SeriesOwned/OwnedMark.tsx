"use client";

import { useT } from "@/i18n/client/use-t";

import { useSeriesOwned } from "../use-series-owned";

export function OwnedMark({
  slug,
  workId,
  positions,
}: {
  slug: string;
  workId: string;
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
