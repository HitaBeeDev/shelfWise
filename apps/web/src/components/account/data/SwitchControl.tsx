"use client";

import type { SaveStatus } from "@/components/account/settings/save-status.types";
import { SettingSwitch } from "@/components/account/settings/SettingSwitch";
import { useT } from "@/i18n/client/use-t";

export function SwitchControl({
  on,
  busy,
  status,
  disabled,
  onClick,
  titleId,
  descriptionId,
}: {
  on: boolean;
  busy: boolean;
  status: SaveStatus;
  disabled?: boolean;
  onClick: () => void;
  titleId: string;
  descriptionId: string;
}) {
  const t = useT();
  return (
    <div className="flex items-center gap-2.5">
      <span aria-live="polite" className="text-xs text-ink-muted tabular-nums">
        {status === "saved" ? (
          <span data-st-note="" className="inline-flex items-center gap-1 text-ink">
            <svg aria-hidden viewBox="0 0 16 16" className="size-3">
              <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
            </svg>
            {t("data.saved")}
          </span>
        ) : (
          <span aria-hidden>{t(on ? "data.on" : "data.off")}</span>
        )}
      </span>
      <SettingSwitch
        on={on}
        busy={busy}
        disabled={disabled}
        onClick={onClick}
        labelledBy={titleId}
        describedBy={descriptionId}
      />
    </div>
  );
}
