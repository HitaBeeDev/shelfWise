"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { useViewHistory } from "../use-view-history";

/** The switch stays on. */
export function ClearViewedButton({ className }: { className?: string }) {
  const history = useViewHistory();
  const t = useT();
  if (!history) return null;
  return (
    <button
      type="button"
      onClick={history.clear}
      disabled={history.pending}
      className={cn(
        "text-sm font-medium text-accent underline-offset-4 hover:underline disabled:opacity-60",
        "focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      {t("personal.clear")}
    </button>
  );
}
