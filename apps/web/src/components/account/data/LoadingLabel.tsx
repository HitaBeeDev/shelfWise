"use client";

import { useT } from "@/i18n/client";

export function LoadingLabel() {
  const t = useT();
  return <span className="text-xs text-ink-muted">{t("common.loading")}</span>;
}
