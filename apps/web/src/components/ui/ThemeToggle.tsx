"use client";

import { useSyncExternalStore } from "react";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import type { ThemePreference } from "@/lib/theme";
import { readThemePreference } from "@/lib/theme-preference/read-theme-preference";
import { subscribeThemePreference } from "@/lib/theme-preference/subscribe-theme-preference";
import { writeThemePreference } from "@/lib/theme-preference/write-theme-preference";
import { cn } from "@/lib/utils";

const OPTIONS: { value: ThemePreference; label: MessageKey }[] = [
  { value: "system", label: "ui.theme.system" },
  { value: "light", label: "ui.theme.light" },
  { value: "dark", label: "ui.theme.dark" },
];

export function ThemeToggle({ className }: { className?: string }) {
  const pref = useSyncExternalStore(
    subscribeThemePreference,
    readThemePreference,
    () => "system" as const,
  );
  const t = useT();
  const index = OPTIONS.findIndex((o) => o.value === pref);

  return (
    <div
      role="group"
      aria-label={t("ui.theme")}
      className={cn(
        "relative inline-grid h-8 grid-cols-3 border-2 border-current text-xs font-bold uppercase",
        className,
      )}
    >
      <span
        aria-hidden
        style={{ translate: `${index * 100}% 0` }}
        className="absolute inset-y-0 left-0 w-1/3 bg-current transition-[translate] duration-(--motion-standard) ease-page"
      />
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={pref === option.value}
          onClick={() => writeThemePreference(option.value)}
          className={cn(
            "relative z-10 min-w-16 px-2 tracking-wide transition-colors duration-(--motion-standard)",
            "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring",
            pref === option.value ? "text-paper" : "text-current hover:opacity-70",
          )}
        >
          {t(option.label)}
        </button>
      ))}
    </div>
  );
}
