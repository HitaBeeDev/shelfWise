"use client";

import type { SearchConstraint } from "@shelfwise/shared";

import { useSearchText, useT } from "@/i18n/client";

/** "Under €15. Remove this from the search", in the page's language. */
export function ChipRemoveLabel({ label }: { label: string }) {
  const t = useT();
  return <>{t("chips.remove", { label: useSearchText()(label) })}</>;
}

/** "Use price again". */
export function UseAgainText({ constraint }: { constraint: SearchConstraint }) {
  const t = useT();
  return <>{t("chips.useAgain", { what: t(`constraint.${constraint}`) })}</>;
}
