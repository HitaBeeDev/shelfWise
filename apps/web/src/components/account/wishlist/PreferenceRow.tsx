"use client";

import { type ReactNode, useId, useState } from "react";

import { SettingSwitch } from "@/components/account/settings/SettingSwitch";

/**
 * The whole row's name is the switch's label.
 */
export function PreferenceRow({
  title,
  description,
  checked,
  onChange,
  disabled,
  children,
}: {
  title: ReactNode;
  description: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => Promise<unknown>;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState<boolean | null>(null);
  const on = pending ?? checked;

  const toggle = async () => {
    if (pending !== null) return;
    setPending(!checked);
    try {
      await onChange(!checked);
    } catch {
      // Refused: the switch returns to the saved state; the toast explains.
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="grid gap-2.5 py-3">
      <div className="flex items-start justify-between gap-6">
        <div className="grid gap-0.5">
          <p id={titleId} className="text-sm font-medium text-ink">
            {title}
          </p>
          <p id={descriptionId} className="text-[0.8125rem] leading-snug text-ink-muted">
            {description}
          </p>
        </div>
        <div className="mt-0.5">
          <SettingSwitch
            on={on}
            busy={pending !== null}
            disabled={disabled}
            onClick={() => void toggle()}
            labelledBy={titleId}
            describedBy={descriptionId}
          />
        </div>
      </div>
      {children}
    </div>
  );
}
