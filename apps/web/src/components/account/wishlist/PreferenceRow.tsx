"use client";

import { type ReactNode, useId, useState } from "react";

import { SettingSwitch } from "@/components/account/settings/SettingSwitch";

/**
 * ★ One setting in a small dialog: its name and a short line under it on the left, a
 * compact switch on the right (the whole row's name is the switch's label).
 *
 * The switch is the account's shared SettingSwitch (40×22, ink when on, 180ms).
 *
 * It shows the reader's choice at once and marks the row busy while the API answers;
 * if the API refuses, it goes back to the saved state (the hook's toast says why). It
 * never changes by itself: the saved value comes from the server.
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
  /** The saved state. */
  checked: boolean;
  onChange: (next: boolean) => Promise<unknown>;
  disabled?: boolean;
  /** Shown under the row (the share link, while shared). */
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
