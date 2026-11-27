"use client";

import { useSyncExternalStore } from "react";

import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: { value: ThemePreference; label: MessageKey }[] = [
  { value: "system", label: "ui.theme.system" },
  { value: "light", label: "ui.theme.light" },
  { value: "dark", label: "ui.theme.dark" },
];

const listeners = new Set<() => void>();

function read(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function write(pref: ThemePreference) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Private mode: the choice still applies for this page view.
  }
  if (pref === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = pref;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Three-way switch: follow the system, or force light / dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const pref = useSyncExternalStore(subscribe, read, () => "system" as const);
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t("ui.theme")}
      className={cn(
        "inline-flex rounded-sm border border-line bg-surface p-0.5 text-xs font-medium",
        className,
      )}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={pref === option.value}
          onClick={() => write(option.value)}
          className={cn(
            "rounded-xs px-2.5 py-1 text-ink-muted transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            "hover:text-ink aria-pressed:bg-ink aria-pressed:text-paper",
          )}
        >
          {t(option.label)}
        </button>
      ))}
    </div>
  );
}
