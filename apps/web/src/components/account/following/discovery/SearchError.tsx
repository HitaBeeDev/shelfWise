"use client";

import { useT } from "@/i18n/client/use-t";

export function SearchError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <p className="py-3 text-sm text-ink-muted">
      {t("circle.searchFailed")}{" "}
      <button
        type="button"
        onClick={onRetry}
        className="font-medium text-ink underline underline-offset-4"
      >
        {t("edition.retry")}
      </button>
    </p>
  );
}
