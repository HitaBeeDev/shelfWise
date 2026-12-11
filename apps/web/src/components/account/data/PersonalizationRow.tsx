"use client";

import { usePersonalization } from "@/components/shop/personal/use-personalization";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { INTL_LOCALE } from "@/i18n/config/config.constants";

import { LoadingLabel } from "./LoadingLabel";
import { SettingDetail } from "./SettingDetail";
import { SettingRow } from "./SettingRow";
import { SwitchControl } from "./SwitchControl";
import { useToastedToggle } from "./useToastedToggle";

export function PersonalizationRow() {
  const t = useT();
  const lang = useLang();
  const personalization = usePersonalization();
  const toggle = useToastedToggle(
    personalization?.enabled ?? false,
    personalization && ((next) => personalization.setAsync(next)),
  );
  const since =
    personalization?.enabled && personalization.since
      ? new Intl.DateTimeFormat(INTL_LOCALE[lang], {
          dateStyle: "long",
          timeZone: "Europe/Berlin",
        }).format(new Date(personalization.since))
      : null;

  return (
    <SettingRow
      id="personalization"
      title={t("settings.personalization")}
      description={t("data.personalization.desc")}
      note={
        <p className="text-ink-muted">
          {since
            ? t("personalSettings.onSince", { date: since })
            : t("settings.personalizationHint")}
        </p>
      }
      control={(ids) =>
        personalization ? (
          <SwitchControl {...toggle} onClick={() => void toggle.toggle()} {...ids} />
        ) : (
          <LoadingLabel />
        )
      }
      details={
        <>
          <p>{t("personalSettings.body")}</p>
          <SettingDetail label={t("data.whatWeKeep")}>
            {t("data.personalization.stored")}
          </SettingDetail>
        </>
      }
    />
  );
}
