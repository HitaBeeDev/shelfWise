"use client";

import { RECENTLY_VIEWED_MAX } from "@shelfwise/shared";

import { useViewHistory } from "@/components/shop/personal/use-view-history";
import { useT } from "@/i18n/client/use-t";

import { LoadingLabel } from "./LoadingLabel";
import { SettingDetail } from "./SettingDetail";
import { SettingRow } from "./SettingRow";
import { SwitchControl } from "./SwitchControl";
import { TEXT_ACTION } from "./textAction";
import { useToastedToggle } from "./useToastedToggle";

export function HistoryRow() {
  const t = useT();
  const history = useViewHistory();
  const toggle = useToastedToggle(
    history?.remembering ?? false,
    history && ((next) => history.setRememberingAsync(next)),
  );
  return (
    <SettingRow
      id="recently-viewed"
      title={t("data.viewed.title")}
      description={t("data.viewed.desc", { max: RECENTLY_VIEWED_MAX })}
      note={
        <>
          <p className="text-ink">{t("data.viewed.consequence")}</p>
          {history?.remembering && (
            <p className="pt-1">
              <button
                type="button"
                onClick={history.clear}
                disabled={history.pending}
                className={TEXT_ACTION}
              >
                {t("data.viewed.clearNow")}
              </button>
            </p>
          )}
        </>
      }
      control={(ids) =>
        history ? (
          <SwitchControl {...toggle} onClick={() => void toggle.toggle()} {...ids} />
        ) : (
          <LoadingLabel />
        )
      }
      details={
        <>
          <SettingDetail label={t("data.whatWeKeep")}>
            {t("data.viewed.stored", { max: RECENTLY_VIEWED_MAX })}
          </SettingDetail>
          <SettingDetail label={t("data.why")}>{t("data.viewed.why")}</SettingDetail>
        </>
      }
    />
  );
}
