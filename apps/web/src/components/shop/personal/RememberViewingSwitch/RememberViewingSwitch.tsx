"use client";

import { Switch } from "@/components/ui/Switch";
import { useT } from "@/i18n/client/use-t";

import { useViewHistory } from "../use-view-history";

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
