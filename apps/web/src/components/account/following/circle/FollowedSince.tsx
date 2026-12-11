"use client";

import { useFormat, useT } from "@/i18n/client";

export function FollowedSince({ at }: { at: string }) {
  const t = useT();
  const format = useFormat();
  return <>{t("circle.since", { date: format.shortDate(at) })}</>;
}
