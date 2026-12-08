"use client";

import { Switch } from "@/components/ui/Switch";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { useViewHistory } from "./use-view-history";

/**
 * Opt-in. Turning it off deletes what was remembered.
 */
export function RememberViewingSwitch({ className }: { className?: string }) {
  const history = useViewHistory();
  const t = useT();
  if (!history) return null;
  return (
    <Switch
      checked={history.remembering}
      onChange={history.setRemembering}
      disabled={history.pending}
      className={className}
    >
      {t("personal.remember")}
    </Switch>
  );
}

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
