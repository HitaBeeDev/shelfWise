"use client";

import { useId, useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { InterestsPanel } from "./InterestsPanel";
import { SettingDetail } from "./SettingDetail";
import { SettingRow } from "./SettingRow";

export function InterestsRow({ userId }: { userId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <SettingRow
      id="interests"
      title={t("settings.interests")}
      description={t("data.interests.desc")}
      control={() => (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className={cn(squareButton("outline"), "h-8 px-3 text-xs")}
        >
          {t(open ? "data.interests.close" : "data.interests.choose")}
        </button>
      )}
      details={
        <>
          <SettingDetail label={t("data.whatWeKeep")}>{t("data.interests.stored")}</SettingDetail>
          <SettingDetail label={t("data.why")}>{t("data.interests.why")}</SettingDetail>
        </>
      }
    >
      <InterestsPanel id={panelId} open={open} userId={userId} />
    </SettingRow>
  );
}
