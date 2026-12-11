"use client";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

export function FollowedSince({ at }: { at: string }) {
  const t = useT();
  const format = useFormat();
  return <>{t("circle.since", { date: format.shortDate(at) })}</>;
}
