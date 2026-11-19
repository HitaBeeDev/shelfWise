"use client";

import { Switch } from "@/components/ui/Switch";

import { usePersonalization } from "./use-personalization";

/** "Personalised suggestions" (CHECKLIST 25.2): the reader's consent, on or off. */
export function PersonalizationSwitch({ className }: { className?: string }) {
  const personalization = usePersonalization();
  if (!personalization) return null;
  return (
    <Switch
      checked={personalization.enabled}
      onChange={personalization.set}
      disabled={personalization.pending}
      className={className}
    >
      Personalised suggestions
    </Switch>
  );
}
