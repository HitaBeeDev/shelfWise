"use client";

import { useT } from "@/i18n/client/use-t";

export function NoSupportRequests() {
  const t = useT();
  return (
    <div className="grid justify-items-start gap-1 py-6">
      <p className="text-lg font-medium">{t("supportHistory.empty")}</p>
      <p className="text-ink-muted">{t("supportHistory.emptyHint")}</p>
      <p className="mt-3 text-xs text-ink-muted">{t("inbox.demoNote")}</p>
    </div>
  );
}
