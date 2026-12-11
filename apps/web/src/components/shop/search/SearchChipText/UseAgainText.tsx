"use client";

import type { SearchConstraint } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

export function UseAgainText({ constraint }: { constraint: SearchConstraint }) {
  const t = useT();
  return <>{t("chips.useAgain", { what: t(`constraint.${constraint}`) })}</>;
}
