"use client";

import type { SearchConstraint } from "@shelfwise/shared";

import { useSearchText, useT } from "@/i18n/client";

export function ChipRemoveLabel({ label }: { label: string }) {
  const t = useT();
  return <>{t("chips.remove", { label: useSearchText()(label) })}</>;
}

export function UseAgainText({ constraint }: { constraint: SearchConstraint }) {
  const t = useT();
  return <>{t("chips.useAgain", { what: t(`constraint.${constraint}`) })}</>;
}
