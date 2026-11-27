"use client";

import { Switch } from "@/components/ui/Switch";
import { useT } from "@/i18n/client";

import { usePersonalization } from "./use-personalization";

/** "Personalised suggestions" (CHECKLIST 25.2): the reader's consent, on or off. */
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
