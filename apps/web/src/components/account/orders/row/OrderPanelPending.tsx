"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client/use-t";

export function OrderPanelPending({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const t = useT();
  if (failed) {
    return (
      <p className="pb-5 text-sm text-ink-muted">
        {t("archive.detailsFailed")}{" "}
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
  return (
    <div className="grid gap-2 pb-5">
      <Skeleton className="h-14 w-full rounded-none" />
      <Skeleton className="h-14 w-full rounded-none" />
    </div>
  );
}
