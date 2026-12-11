"use client";

import { Switch } from "@/components/ui/Switch";
import { useT } from "@/i18n/client/use-t";

import { usePersonalization } from "./use-personalization";

export function PersonalizationSwitch({ className }: { className?: string }) {
  const personalization = usePersonalization();
  const t = useT();
  if (!personalization) return null;
  return (
    <Switch
      checked={personalization.enabled}
      onChange={personalization.set}
      disabled={personalization.pending}
      className={className}
    >
      {t("personal.switch")}
    </Switch>
  );
}
