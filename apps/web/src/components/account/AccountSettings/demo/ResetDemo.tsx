"use client";

import { useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SettingsSection } from "../../SettingsSection/SettingsSection";
import { ResetDemoDialog } from "./ResetDemoDialog";
import { useResetDemo } from "./use-reset-demo";

export function ResetDemo() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const reset = useResetDemo(() => setOpen(false));
  return (
    <SettingsSection
      id="demo-data"
      title={t("demoReset.title")}
      description={t("demoReset.description")}
    >
      <button
        type="button"
        onClick={() => {
          reset.reset();
          setOpen(true);
        }}
        className={cn(squareButton("outline"), "h-9 justify-self-start px-3")}
      >
        {t("demoReset.button")}
      </button>
      <ResetDemoDialog open={open} onClose={() => setOpen(false)} reset={reset} />
    </SettingsSection>
  );
}
