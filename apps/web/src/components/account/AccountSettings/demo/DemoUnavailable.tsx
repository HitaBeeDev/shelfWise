"use client";

import { useT } from "@/i18n/client/use-t";

export function DemoUnavailable() {
  const t = useT();
  return <p className="text-sm text-ink-muted">{t("demoGuest.unavailable")}</p>;
}
