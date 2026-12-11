"use client";

import { useSearchText } from "@/i18n/client/use-search-text";
import { useT } from "@/i18n/client/use-t";

export function ChipRemoveLabel({ label }: { label: string }) {
  const t = useT();
  return <>{t("chips.remove", { label: useSearchText()(label) })}</>;
}
