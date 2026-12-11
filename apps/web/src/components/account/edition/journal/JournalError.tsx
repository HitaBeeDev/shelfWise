"use client";

import { useT } from "@/i18n/client/use-t";

export function JournalError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div className="grid content-start gap-3">
      <p className="text-ink-muted">{t("edition.loadError")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="justify-self-start border-b-2 border-current pb-0.5 text-sm font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        {t("edition.retry")}
      </button>
    </div>
  );
}
