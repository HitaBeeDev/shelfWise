"use client";

import { useDismissals } from "@/components/shop/personal/use-dismissals";
import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";

import { SettingDetail } from "./SettingDetail";
import { SettingRow } from "./SettingRow";
import { TEXT_ACTION } from "./textAction";

export function HiddenRow() {
  const t = useT();
  const toast = useToast();
  const { count, clear } = useDismissals();
  return (
    <SettingRow
      id="hidden-suggestions"
      title={t("settings.hidden")}
      description={t("data.hidden.desc")}
      note={
        <p className="text-ink" aria-live="polite">
          {count === null
            ? t("common.loading")
            : count === 0
              ? t("hidden.none")
              : t(count === 1 ? "hidden.one" : "hidden.other", { count })}
        </p>
      }
      control={() =>
        count !== null &&
        count > 0 && (
          <button
            type="button"
            disabled={clear.isPending}
            aria-busy={clear.isPending || undefined}
            onClick={() =>
              clear.mutate(undefined, {
                onSuccess: () => toast({ title: t("hidden.back"), variant: "success" }),
              })
            }
            className={TEXT_ACTION}
          >
            {t("hidden.show")}
          </button>
        )
      }
      details={
        <>
          <SettingDetail label={t("data.whatWeKeep")}>{t("data.hidden.stored")}</SettingDetail>
          <SettingDetail label={t("data.why")}>{t("data.hidden.why")}</SettingDetail>
        </>
      }
    />
  );
}
