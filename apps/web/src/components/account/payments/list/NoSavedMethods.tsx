"use client";

import { useT } from "@/i18n/client/use-t";

export function NoSavedMethods() {
  const t = useT();
  return (
    <div data-st-in="" className="grid justify-items-start gap-1 pt-6">
      <p className="text-lg font-medium">{t("methods.empty")}</p>
      <p className="text-ink-muted">{t("methods.emptyHint")}</p>
    </div>
  );
}
