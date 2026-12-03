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

/**
 * Three-way switch: follow the system, or force light / dark. Drawn like the header's
 * language switch: a rectangular frame in the current colour, a block that slides to the
 * chosen third (220ms), the chosen label in the page colour on it.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const pref = useSyncExternalStore(subscribe, read, () => "system" as const);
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
          onClick={() => write(option.value)}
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
